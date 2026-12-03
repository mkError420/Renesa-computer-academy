<?php
declare(strict_types=1);

/**
 * PHP 8.1+ REST API Front Controller for Renesh Computer (MySQL PDO backend).
 * Compatible with cPanel / InfinityFree Apache + OpenAPI 3.0.3 contract.
 */

require_once __DIR__ . '/../src/Database.php';
require_once __DIR__ . '/../src/Auth.php';
require_once __DIR__ . '/../src/Validator.php';
require_once __DIR__ . '/../src/CertificateRepository.php';
require_once __DIR__ . '/../src/AppRepository.php';

use AldenAdvisory\AppRepository;
use AldenAdvisory\Auth;
use AldenAdvisory\CertificateRepository;
use AldenAdvisory\Database;
use AldenAdvisory\Validator;

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$rawPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$apiPos = strpos($rawPath, '/api');
$path = $apiPos !== false ? substr($rawPath, $apiPos) : $rawPath;
$path = rtrim($path, '/') ?: '/';

function jsonResponse(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * @return array<string, mixed>
 */
function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonResponse(['error' => 'Invalid JSON request payload.'], 400);
    }
    return $decoded;
}

function isDuplicateKeyException(PDOException $e): bool
{
    return $e->getCode() === '23000' || (($e->errorInfo[1] ?? null) === 1062);
}

try {
    $cfg = Database::config();
    $pdo = Database::connection();
    $repo = new AppRepository($pdo);
    $certRepo = new CertificateRepository($pdo);
    $auth = new Auth($pdo, (string) ($cfg['session_secret'] ?? ''));
    $configuredPasscode = trim((string) ($cfg['admin_passcode'] ?? ''));
    $backupDir = (string) ($cfg['backup_dir'] ?? (__DIR__ . '/../backups'));

    $getAuthMode = static function () use ($configuredPasscode, $repo): string {
        if ($configuredPasscode !== '') {
            return 'env_passcode';
        }
        return $repo->hasDatabaseAdmin() ? 'database_admin' : 'setup_required';
    };

    $requireAdmin = static function () use ($auth): array {
        $token = Auth::extractBearerToken();
        if ($token === null) {
            jsonResponse(['error' => 'Authentication required.'], 401);
        }
        $claims = $auth->verify($token);
        if ($claims === null) {
            jsonResponse(['error' => 'Session expired or invalid. Please sign in again.'], 401);
        }
        return $claims;
    };

    // -------------------------------------------------------------------------
    // Public Endpoints & OpenAPI Documentation
    // -------------------------------------------------------------------------

    if ($method === 'GET' && $path === '/api/health') {
        jsonResponse(['status' => 'ok', 'timestamp' => gmdate('c')]);
    }

    if ($method === 'GET' && $path === '/api/openapi.json') {
        $specPath = __DIR__ . '/../config/openapi.json';
        if (is_file($specPath)) {
            header('Content-Type: application/json; charset=utf-8');
            readfile($specPath);
            exit;
        }
        jsonResponse(['error' => 'OpenAPI specification not found.'], 404);
    }

    if ($method === 'GET' && $path === '/api/docs') {
        $docsPath = __DIR__ . '/../config/docs.html';
        if (is_file($docsPath)) {
            header('Content-Type: text/html; charset=utf-8');
            readfile($docsPath);
            exit;
        }
        http_response_code(404);
        echo 'API documentation page not found.';
        exit;
    }

    if ($method === 'GET' && $path === '/api/public/overview') {
        jsonResponse($repo->getPublicOverview());
    }

    if ($method === 'GET' && $path === '/api/services') {
        jsonResponse($repo->listServices(false));
    }

    if ($method === 'GET' && $path === '/api/topics') {
        $topics = $repo->listTopics(false);
        $category = isset($_GET['category']) && is_string($_GET['category']) ? trim($_GET['category']) : '';
        $level = isset($_GET['level']) && is_string($_GET['level']) ? trim($_GET['level']) : '';
        $q = isset($_GET['q']) && is_string($_GET['q']) ? mb_strtolower(trim($_GET['q'])) : '';

        if ($category !== '' && $category !== 'All') {
            $topics = array_values(array_filter(
                $topics,
                static fn (array $t): bool => strcasecmp((string) $t['category'], $category) === 0
            ));
        }
        if ($level !== '' && $level !== 'All') {
            $topics = array_values(array_filter(
                $topics,
                static fn (array $t): bool => strcasecmp((string) $t['level'], $level) === 0
            ));
        }
        if ($q !== '') {
            $topics = array_values(array_filter(
                $topics,
                static fn (array $t): bool => str_contains(mb_strtolower((string) $t['title']), $q)
                    || str_contains(mb_strtolower((string) $t['courseCode']), $q)
                    || str_contains(mb_strtolower((string) $t['summary']), $q)
                    || str_contains(mb_strtolower((string) $t['category']), $q)
            ));
        }

        jsonResponse($topics);
    }

    if ($method === 'GET' && preg_match('#^/api/certificates/verify/([^/]+)$#', $path, $matches)) {
        $rawCode = rawurldecode($matches[1]);
        $normalized = Validator::normalizeCertificateCode($rawCode);
        if (!Validator::isValidCertificateCodeFormat($normalized)) {
            jsonResponse([
                'error' => 'Certificate ID must be 4–40 letters, digits, or hyphens (for example, CERT-2026-001).',
            ], 400);
        }
        jsonResponse($certRepo->verifyByCode($normalized));
    }

    // -------------------------------------------------------------------------
    // Admin Authentication Endpoints
    // -------------------------------------------------------------------------

    if ($method === 'GET' && $path === '/api/admin/auth/status') {
        $token = Auth::extractBearerToken();
        $claims = $token !== null ? $auth->verify($token) : null;
        jsonResponse([
            'mode' => $getAuthMode(),
            'authenticated' => $claims !== null,
            'adminEmail' => $claims !== null ? $claims['email'] : null,
        ]);
    }

    if ($method === 'POST' && $path === '/api/admin/auth/setup') {
        if ($getAuthMode() !== 'setup_required') {
            jsonResponse([
                'error' => 'Administrator credentials are already configured. Please sign in.',
            ], 409);
        }

        $validated = Validator::validateAdminSetup(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }

        $hash = Auth::hashPassword($validated['data']['password']);
        $created = $repo->claimInitialAdmin($validated['data']['email'], $hash);
        if ($created === null) {
            jsonResponse([
                'error' => 'Administrator credentials were already claimed. Please sign in.',
            ], 409);
        }

        $session = $auth->sign('admin:' . $created['id'], $created['email']);
        jsonResponse([
            'token' => $session['token'],
            'expiresAt' => $session['expiresAt'],
            'adminEmail' => $created['email'],
            'mode' => 'database_admin',
        ], 201);
    }

    if ($method === 'POST' && $path === '/api/admin/auth/login') {
        $mode = $getAuthMode();
        if ($mode === 'setup_required') {
            jsonResponse([
                'error' => 'No administrator account has been set up yet. Complete initial setup first.',
            ], 400);
        }

        $validated = Validator::validateAdminLogin(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }

        $data = $validated['data'];

        if ($mode === 'env_passcode') {
            if (!Auth::verifyEnvPasscode($data['password'], $configuredPasscode)) {
                jsonResponse(['error' => 'Invalid administrator credentials.'], 401);
            }
            $adminEmail = $data['email'] ?? 'administrator@renesacomputer.example';
            $session = $auth->sign('admin:env', $adminEmail);
            jsonResponse([
                'token' => $session['token'],
                'expiresAt' => $session['expiresAt'],
                'adminEmail' => $adminEmail,
                'mode' => $mode,
            ]);
        }

        $admin = $repo->findAdminByEmail($data['email']);
        if ($admin === null || !Auth::verifyPassword($data['password'], (string) $admin['password_hash'])) {
            jsonResponse(['error' => 'Invalid administrator email or password.'], 401);
        }

        $session = $auth->sign('admin:' . $admin['id'], (string) $admin['email']);
        jsonResponse([
            'token' => $session['token'],
            'expiresAt' => $session['expiresAt'],
            'adminEmail' => (string) $admin['email'],
            'mode' => $mode,
        ]);
    }

    if ($method === 'POST' && $path === '/api/admin/auth/logout') {
        $requireAdmin();
        $token = Auth::extractBearerToken();
        if ($token !== null) {
            $auth->revoke($token);
        }
        jsonResponse(['ok' => true]);
    }

    // -------------------------------------------------------------------------
    // Protected Admin Operations
    // -------------------------------------------------------------------------

    if ($method === 'GET' && $path === '/api/admin/dashboard') {
        $requireAdmin();
        jsonResponse($repo->getDashboardStats($backupDir));
    }

    // Admin Services CRUD
    if ($method === 'GET' && $path === '/api/admin/services') {
        $requireAdmin();
        jsonResponse($repo->listServices(true));
    }

    if ($method === 'POST' && $path === '/api/admin/services') {
        $requireAdmin();
        $validated = Validator::validateServiceInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        jsonResponse($repo->createService($validated['data']), 201);
    }

    if (preg_match('#^/api/admin/services/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'Invalid service ID.'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateServiceInput(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            $updated = $repo->updateService($id, $validated['data']);
            if ($updated === null) {
                jsonResponse(['error' => 'Service not found.'], 404);
            }
            jsonResponse($updated);
        }

        if ($method === 'DELETE') {
            if (!$repo->deleteService($id)) {
                jsonResponse(['error' => 'Service not found.'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin Topics CRUD
    if ($method === 'GET' && $path === '/api/admin/topics') {
        $requireAdmin();
        jsonResponse($repo->listTopics(true));
    }

    if ($method === 'POST' && $path === '/api/admin/topics') {
        $requireAdmin();
        $validated = Validator::validateTopicInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        try {
            jsonResponse($repo->createTopic($validated['data']), 201);
        } catch (PDOException $e) {
            if (isDuplicateKeyException($e)) {
                jsonResponse(['error' => 'A training topic with that course code already exists.'], 409);
            }
            throw $e;
        }
    }

    if (preg_match('#^/api/admin/topics/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'Invalid topic ID.'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateTopicInput(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            try {
                $updated = $repo->updateTopic($id, $validated['data']);
                if ($updated === null) {
                    jsonResponse(['error' => 'Training topic not found.'], 404);
                }
                jsonResponse($updated);
            } catch (PDOException $e) {
                if (isDuplicateKeyException($e)) {
                    jsonResponse(['error' => 'A training topic with that course code already exists.'], 409);
                }
                throw $e;
            }
        }

        if ($method === 'DELETE') {
            if (!$repo->deleteTopic($id)) {
                jsonResponse(['error' => 'Training topic not found.'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin Certificates CRUD
    if ($method === 'GET' && $path === '/api/admin/certificates') {
        $requireAdmin();
        jsonResponse($repo->listCertificates());
    }

    if ($method === 'POST' && $path === '/api/admin/certificates') {
        $requireAdmin();
        $validated = Validator::validateCertificateInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        try {
            jsonResponse($repo->createCertificate($validated['data']), 201);
        } catch (PDOException $e) {
            if (isDuplicateKeyException($e)) {
                jsonResponse(['error' => 'A certificate with that ID number already exists.'], 409);
            }
            throw $e;
        }
    }

    if (preg_match('#^/api/admin/certificates/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'Invalid certificate ID.'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateCertificateInput(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            try {
                $updated = $repo->updateCertificate($id, $validated['data']);
                if ($updated === null) {
                    jsonResponse(['error' => 'Certificate not found.'], 404);
                }
                jsonResponse($updated);
            } catch (PDOException $e) {
                if (isDuplicateKeyException($e)) {
                    jsonResponse(['error' => 'Another certificate already uses that ID number.'], 409);
                }
                throw $e;
            }
        }

        if ($method === 'DELETE') {
            if (!$repo->deleteCertificate($id)) {
                jsonResponse(['error' => 'Certificate not found.'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin Site Settings
    if ($method === 'GET' && $path === '/api/admin/settings') {
        $requireAdmin();
        jsonResponse($repo->getSettings());
    }

    if ($method === 'PUT' && $path === '/api/admin/settings') {
        $requireAdmin();
        $validated = Validator::validateSettingsInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        jsonResponse($repo->updateSettings($validated['data']));
    }

    // Admin Users & Roles Management
    if ($method === 'GET' && $path === '/api/admin/users') {
        $requireAdmin();
        jsonResponse($repo->listAdmins());
    }

    if ($method === 'POST' && $path === '/api/admin/users') {
        $requireAdmin();
        $validated = Validator::validateAdminCreate(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        try {
            $hash = Auth::hashPassword($validated['data']['password']);
            $created = $repo->createAdmin($validated['data']['email'], $validated['data']['role'], $hash);
            jsonResponse($created, 201);
        } catch (PDOException $e) {
            if (isDuplicateKeyException($e)) {
                jsonResponse(['error' => 'এই ইমেইলটি দিয়ে আগেই একটি অ্যাডমিন অ্যাকাউন্ট রয়েছে।'], 409);
            }
            throw $e;
        }
    }

    if (preg_match('#^/api/admin/users/([^/]+)$#', $path, $matches)) {
        $claims = $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'অবৈধ অ্যাডমিন আইডি।'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateAdminUpdate(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            try {
                $newHash = $validated['data']['password'] !== null
                    ? Auth::hashPassword($validated['data']['password'])
                    : null;
                $updated = $repo->updateAdmin($id, $validated['data']['email'], $validated['data']['role'], $newHash);
                if ($updated === null) {
                    jsonResponse(['error' => 'অ্যাডমিন অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।'], 404);
                }

                $response = ['user' => $updated];
                if ($claims['sub'] === 'admin:' . $id) {
                    $session = $auth->sign('admin:' . $updated['id'], (string) $updated['email']);
                    $response['refreshedSession'] = [
                        'token' => $session['token'],
                        'expiresAt' => $session['expiresAt'],
                        'adminEmail' => $updated['email'],
                    ];
                }
                jsonResponse($response);
            } catch (PDOException $e) {
                if (isDuplicateKeyException($e)) {
                    jsonResponse(['error' => 'অন্য একটি অ্যাকাউন্টে এই ইমেইলটি ব্যবহৃত হচ্ছে।'], 409);
                }
                throw $e;
            }
        }

        if ($method === 'DELETE') {
            if ($claims['sub'] === 'admin:' . $id) {
                jsonResponse(['error' => 'বর্তমানে লগইন থাকা নিজের অ্যাকাউন্ট মুছে ফেলা যাবে না।'], 400);
            }
            if (count($repo->listAdmins()) <= 1) {
                jsonResponse(['error' => 'সিস্টেমে অন্তত একজন অ্যাডমিন থাকা আবশ্যক।'], 400);
            }
            if (!$repo->deleteAdmin($id)) {
                jsonResponse(['error' => 'অ্যাডমিন অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin Backups
    if ($method === 'GET' && $path === '/api/admin/backups') {
        $requireAdmin();
        jsonResponse($repo->listBackups($backupDir));
    }

    if ($method === 'POST' && $path === '/api/admin/backups') {
        $requireAdmin();
        jsonResponse($repo->createBackupSnapshot($backupDir), 201);
    }

    if ($method === 'GET' && preg_match('#^/api/admin/backups/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $filename = rawurldecode($matches[1]);
        if (!Validator::isSafeBackupFilename($filename)) {
            jsonResponse(['error' => 'Invalid backup filename.'], 400);
        }
        $content = $repo->readBackupFile($backupDir, $filename);
        if ($content === null) {
            jsonResponse(['error' => 'Backup file not found.'], 404);
        }
        header('Content-Type: application/json; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        echo $content;
        exit;
    }

    jsonResponse(['error' => 'API endpoint not found.'], 404);
} catch (Throwable $e) {
    error_log('API error: ' . $e->getMessage());
    jsonResponse(['error' => 'Internal server error'], 500);
}

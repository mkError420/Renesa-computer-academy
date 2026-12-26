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

function detectImageExtension(string $bytes): ?string
{
    $len = strlen($bytes);
    if ($len >= 3 && substr($bytes, 0, 3) === "\xFF\xD8\xFF") {
        return 'jpg';
    }
    if ($len >= 8 && substr($bytes, 0, 4) === "\x89PNG") {
        return 'png';
    }
    if ($len >= 12 && substr($bytes, 0, 4) === 'RIFF' && substr($bytes, 8, 4) === 'WEBP') {
        return 'webp';
    }
    if ($len >= 6 && substr($bytes, 0, 3) === 'GIF') {
        return 'gif';
    }
    return null;
}

try {
    $cfg = Database::config();
    $pdo = Database::connection();
    $repo = new AppRepository($pdo);
    $certRepo = new CertificateRepository($pdo);
    $auth = new Auth($pdo, (string) ($cfg['session_secret'] ?? ''));
    $configuredPasscode = trim((string) ($cfg['admin_passcode'] ?? ''));
    $backupDir = (string) ($cfg['backup_dir'] ?? (__DIR__ . '/../backups'));
    $uploadsDir = (string) ($cfg['uploads_dir'] ?? (__DIR__ . '/../../uploads'));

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
        if ($claims === null || str_starts_with((string) ($claims['sub'] ?? ''), 'tool-user:')) {
            jsonResponse(['error' => 'Session expired or invalid. Please sign in again.'], 401);
        }
        return $claims;
    };

    $verifyToolAccess = static function () use ($auth, $repo): ?array {
        $token = Auth::extractBearerToken();
        if ($token === null) {
            return null;
        }
        $claims = $auth->verify($token);
        if ($claims === null || !str_starts_with((string) ($claims['sub'] ?? ''), 'tool-user:')) {
            return null;
        }
        $id = Validator::parsePositiveIntId(substr((string) $claims['sub'], strlen('tool-user:')));
        if ($id === null) {
            return null;
        }
        $user = $repo->getToolAccessUserById($id);
        if ($user === null || !$user['isActive']) {
            return null;
        }
        return ['id' => $user['id'], 'username' => $user['username']];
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

    if ($method === 'GET' && $path === '/api/public/about') {
        jsonResponse($repo->getPublicAboutPage());
    }

    if ($method === 'GET' && $path === '/api/services') {
        jsonResponse($repo->listServices(false));
    }

    if ($method === 'GET' && $path === '/api/jobs') {
        $rawCat = isset($_GET['category']) && is_string($_GET['category']) ? trim($_GET['category']) : '';
        $category = ($rawCat === 'Govt' || $rawCat === 'Non-Govt') ? $rawCat : null;
        jsonResponse($repo->listJobCirculars(false, $category));
    }

    if ($method === 'GET' && $path === '/api/tools') {
        $category = isset($_GET['category']) && is_string($_GET['category']) ? trim($_GET['category']) : null;
        $query = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : null;
        jsonResponse($repo->listTools(false, $category, $query));
    }

    if ($method === 'GET' && $path === '/api/online-services') {
        $category = isset($_GET['category']) && is_string($_GET['category']) ? trim($_GET['category']) : null;
        $query = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : null;
        jsonResponse($repo->listOnlineServices(false, $category, $query));
    }

    // Tool Access Authentication (separate from Admin auth)
    if ($method === 'GET' && $path === '/api/tools/auth/status') {
        $verified = $verifyToolAccess();
        jsonResponse([
            'authenticated' => $verified !== null,
            'username' => $verified !== null ? $verified['username'] : null,
        ]);
    }

    if ($method === 'POST' && $path === '/api/tools/auth/login') {
        $validated = Validator::validateToolAccessLogin(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        $user = $repo->findToolAccessUserByUsername($validated['data']['username']);
        if ($user === null || !Auth::verifyPassword($validated['data']['password'], (string) $user['password_hash'])) {
            jsonResponse(['error' => 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।'], 401);
        }
        if (((int) $user['is_active']) !== 1) {
            jsonResponse(['error' => 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।'], 403);
        }
        $session = $auth->sign('tool-user:' . $user['id'], (string) $user['username']);
        jsonResponse([
            'token' => $session['token'],
            'expiresAt' => $session['expiresAt'],
            'username' => (string) $user['username'],
        ]);
    }

    if ($method === 'POST' && $path === '/api/tools/auth/logout') {
        $token = Auth::extractBearerToken();
        if ($token !== null) {
            $auth->revoke($token);
        }
        jsonResponse(['ok' => true]);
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

    // Admin Tools CRUD
    if ($method === 'GET' && $path === '/api/admin/tools') {
        $requireAdmin();
        jsonResponse($repo->listTools(true));
    }

    if ($method === 'POST' && $path === '/api/admin/tools') {
        $requireAdmin();
        $validated = Validator::validateToolInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        try {
            jsonResponse($repo->createTool($validated['data']), 201);
        } catch (PDOException $e) {
            if (isDuplicateKeyException($e)) {
                jsonResponse(['error' => 'A tool with this slug already exists.'], 409);
            }
            throw $e;
        }
    }

    if (preg_match('#^/api/admin/tools/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'Invalid tool ID.'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateToolInput(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            try {
                $updated = $repo->updateTool($id, $validated['data']);
                if ($updated === null) {
                    jsonResponse(['error' => 'Tool not found.'], 404);
                }
                jsonResponse($updated);
            } catch (PDOException $e) {
                if (isDuplicateKeyException($e)) {
                    jsonResponse(['error' => 'A tool with this slug already exists.'], 409);
                }
                throw $e;
            }
        }

        if ($method === 'DELETE') {
            if (!$repo->deleteTool($id)) {
                jsonResponse(['error' => 'Tool not found.'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin Tool Access Users CRUD (Online Tools lock)
    if ($method === 'GET' && $path === '/api/admin/tool-users') {
        $requireAdmin();
        jsonResponse($repo->listToolAccessUsers());
    }

    if ($method === 'POST' && $path === '/api/admin/tool-users') {
        $requireAdmin();
        $validated = Validator::validateToolAccessUserCreate(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        try {
            $hash = Auth::hashPassword($validated['data']['password']);
            $created = $repo->createToolAccessUser(
                $validated['data']['username'],
                $hash,
                $validated['data']['isActive'],
                $validated['data']['notes']
            );
            jsonResponse($created, 201);
        } catch (PDOException $e) {
            if (isDuplicateKeyException($e)) {
                jsonResponse(['error' => 'এই ইউজারনেমটি আগে থেকেই আছে।'], 409);
            }
            throw $e;
        }
    }

    if (preg_match('#^/api/admin/tool-users/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'অবৈধ ইউজার আইডি।'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateToolAccessUserUpdate(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            try {
                $hash = $validated['data']['password'] !== null
                    ? Auth::hashPassword($validated['data']['password'])
                    : null;
                $updated = $repo->updateToolAccessUser(
                    $id,
                    $validated['data']['username'],
                    $hash,
                    $validated['data']['isActive'],
                    $validated['data']['notes']
                );
                if ($updated === null) {
                    jsonResponse(['error' => 'ইউজার খুঁজে পাওয়া যায়নি।'], 404);
                }
                jsonResponse($updated);
            } catch (PDOException $e) {
                if (isDuplicateKeyException($e)) {
                    jsonResponse(['error' => 'অন্য একটি অ্যাকাউন্টে এই ইউজারনেমটি ব্যবহৃত হচ্ছে।'], 409);
                }
                throw $e;
            }
        }

        if ($method === 'DELETE') {
            if (!$repo->deleteToolAccessUser($id)) {
                jsonResponse(['error' => 'ইউজার খুঁজে পাওয়া যায়নি।'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin Online Services CRUD (Bangladesh Government Portals Directory)
    if ($method === 'GET' && $path === '/api/admin/online-services') {
        $requireAdmin();
        jsonResponse($repo->listOnlineServices(true));
    }

    if ($method === 'POST' && $path === '/api/admin/online-services') {
        $requireAdmin();
        $validated = Validator::validateOnlineServiceInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        jsonResponse($repo->createOnlineService($validated['data']), 201);
    }

    if (preg_match('#^/api/admin/online-services/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'অবৈধ আইডি।'], 400);
        }
        if ($method === 'PUT') {
            $validated = Validator::validateOnlineServiceInput(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            $updated = $repo->updateOnlineService($id, $validated['data']);
            if ($updated === null) {
                jsonResponse(['error' => 'সেবাটি খুঁজে পাওয়া যায়নি।'], 404);
            }
            jsonResponse($updated);
        }
        if ($method === 'DELETE') {
            if (!$repo->deleteOnlineService($id)) {
                jsonResponse(['error' => 'সেবাটি খুঁজে পাওয়া যায়নি।'], 404);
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

    if ($method === 'PUT' && $path === '/api/admin/about') {
        $requireAdmin();
        $validated = Validator::validateAboutPageInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        jsonResponse($repo->updateAboutPage($validated['data']));
    }

    if ($method === 'GET' && $path === '/api/admin/about/team') {
        $requireAdmin();
        jsonResponse($repo->listAboutTeamMembers(true));
    }

    if ($method === 'POST' && $path === '/api/admin/about/team') {
        $requireAdmin();
        $validated = Validator::validateAboutTeamMemberInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        jsonResponse($repo->createAboutTeamMember($validated['data']), 201);
    }

    if (preg_match('#^/api/admin/about/team/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'Invalid About team member ID.'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateAboutTeamMemberInput(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            $updated = $repo->updateAboutTeamMember($id, $validated['data']);
            if ($updated === null) {
                jsonResponse(['error' => 'About team member not found.'], 404);
            }
            jsonResponse($updated);
        }

        if ($method === 'DELETE') {
            if (!$repo->deleteAboutTeamMember($id)) {
                jsonResponse(['error' => 'About team member not found.'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin Job Circulars CRUD
    if ($method === 'GET' && $path === '/api/admin/jobs') {
        $requireAdmin();
        jsonResponse($repo->listJobCirculars(true));
    }

    if ($method === 'POST' && $path === '/api/admin/jobs') {
        $requireAdmin();
        $validated = Validator::validateJobCircularInput(readJsonBody());
        if (!$validated['ok']) {
            jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
        }
        jsonResponse($repo->createJobCircular($validated['data']), 201);
    }

    if (preg_match('#^/api/admin/jobs/([^/]+)$#', $path, $matches)) {
        $requireAdmin();
        $id = Validator::parsePositiveIntId($matches[1]);
        if ($id === null) {
            jsonResponse(['error' => 'Invalid job circular ID.'], 400);
        }

        if ($method === 'PUT') {
            $validated = Validator::validateJobCircularInput(readJsonBody());
            if (!$validated['ok']) {
                jsonResponse(['error' => $validated['error'], 'details' => $validated['details']], 400);
            }
            $updated = $repo->updateJobCircular($id, $validated['data']);
            if ($updated === null) {
                jsonResponse(['error' => 'Job circular not found.'], 404);
            }
            jsonResponse($updated);
        }

        if ($method === 'DELETE') {
            if (!$repo->deleteJobCircular($id)) {
                jsonResponse(['error' => 'Job circular not found.'], 404);
            }
            jsonResponse(['deleted' => true, 'id' => $id]);
        }
    }

    // Admin image uploads (services, training, About page, and team members)
    if ($method === 'POST' && $path === '/api/admin/upload-image') {
        $requireAdmin();
        $body = readJsonBody();
        $target = is_string($body['target'] ?? null) ? $body['target'] : '';
        $mimeType = is_string($body['mimeType'] ?? null) ? $body['mimeType'] : '';
        $dataBase64 = is_string($body['dataBase64'] ?? null) ? $body['dataBase64'] : '';

        if (!in_array($target, ['services', 'training', 'service', 'topic', 'about', 'logo', 'jobs'], true)) {
            jsonResponse(['error' => 'Invalid upload target.'], 400);
        }
        if (!in_array($mimeType, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true)) {
            jsonResponse(['error' => 'শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে।'], 400);
        }

        $cleanB64 = preg_replace('/^data:image\/[a-zA-Z0-9+.-]+;base64,/', '', $dataBase64) ?? '';
        $bytes = base64_decode($cleanB64, true);
        if ($bytes === false || strlen($bytes) === 0 || strlen($bytes) > 8 * 1024 * 1024) {
            jsonResponse(['error' => 'ছবির আকার সর্বোচ্চ ৮ মেগাবাইট হতে পারবে।'], 400);
        }

        $ext = detectImageExtension($bytes);
        if ($ext === null) {
            jsonResponse(['error' => 'শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে।'], 400);
        }

        if (!is_dir($uploadsDir) && !mkdir($uploadsDir, 0755, true) && !is_dir($uploadsDir)) {
            jsonResponse(['error' => 'আপলোড ফোল্ডার তৈরি করা যায়নি।'], 500);
        }

        $htaccessFile = rtrim($uploadsDir, DIRECTORY_SEPARATOR . '/') . DIRECTORY_SEPARATOR . '.htaccess';
        if (!is_file($htaccessFile)) {
            @file_put_contents(
                $htaccessFile,
                "Options -Indexes\n<FilesMatch \"\\.(php|phtml|php3|php4|php5|phar)$\">\n  Require all denied\n</FilesMatch>\n"
            );
        }

        $filename = sprintf('%s-%d-%s.%s', $target, time(), bin2hex(random_bytes(4)), $ext);
        $dest = rtrim($uploadsDir, DIRECTORY_SEPARATOR . '/') . DIRECTORY_SEPARATOR . $filename;
        if (file_put_contents($dest, $bytes) === false) {
            jsonResponse(['error' => 'ছবি সংরক্ষণ করা যায়নি।'], 500);
        }

        jsonResponse(['url' => '/uploads/' . $filename], 201);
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

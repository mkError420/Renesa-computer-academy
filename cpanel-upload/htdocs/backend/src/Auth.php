<?php
declare(strict_types=1);

namespace AldenAdvisory;

use PDO;
use Throwable;

/**
 * Cryptographic authentication and HMAC-SHA256 Bearer session token manager.
 */
final class Auth
{
    private const SESSION_TTL_SECONDS = 2592000; // 30 days

    public function __construct(
        private readonly PDO $pdo,
        private readonly string $secret
    ) {
    }

    public static function hashPassword(string $password): string
    {
        return password_hash($password, PASSWORD_DEFAULT);
    }

    public static function verifyPassword(string $password, string $storedHash): bool
    {
        if ($storedHash === '') {
            return false;
        }
        return password_verify($password, $storedHash);
    }

    public static function verifyEnvPasscode(string $provided, string $expected): bool
    {
        if ($expected === '') {
            return false;
        }
        $a = hash('sha256', $provided, true);
        $b = hash('sha256', $expected, true);
        return hash_equals($a, $b);
    }

    public static function extractBearerToken(): ?string
    {
        $header = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? null;

        if ($header === null && function_exists('apache_request_headers')) {
            $headers = apache_request_headers();
            if (is_array($headers)) {
                foreach ($headers as $key => $value) {
                    if (strcasecmp((string) $key, 'Authorization') === 0) {
                        $header = (string) $value;
                        break;
                    }
                }
            }
        }

        if ($header === null && function_exists('getallheaders')) {
            $headers = getallheaders();
            if (is_array($headers)) {
                foreach ($headers as $key => $value) {
                    if (strcasecmp((string) $key, 'Authorization') === 0) {
                        $header = (string) $value;
                        break;
                    }
                }
            }
        }

        if (!is_string($header) || stripos($header, 'Bearer ') !== 0) {
            return null;
        }

        $token = trim(substr($header, 7));
        return $token !== '' ? $token : null;
    }

    /**
     * @return array{token: string, expiresAt: string}
     */
    public function sign(string $subject, string $email): array
    {
        $now = time();
        $exp = $now + self::SESSION_TTL_SECONDS;
        $claims = [
            'sub' => $subject,
            'email' => $email,
            'jti' => bin2hex(random_bytes(16)),
            'iat' => $now,
            'exp' => $exp,
        ];

        $encodedPayload = self::base64UrlEncode((string) json_encode($claims, JSON_UNESCAPED_SLASHES));
        $signature = self::base64UrlEncode(hash_hmac('sha256', $encodedPayload, $this->secret, true));

        return [
            'token' => $encodedPayload . '.' . $signature,
            'expiresAt' => gmdate('c', $exp),
        ];
    }

    /**
     * @return array{sub: string, email: string, jti: string, iat: int, exp: int}|null
     */
    public function verify(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 2) {
            return null;
        }
        [$encodedPayload, $providedSig] = $parts;
        if ($encodedPayload === '' || $providedSig === '') {
            return null;
        }

        $expectedSig = self::base64UrlEncode(hash_hmac('sha256', $encodedPayload, $this->secret, true));
        if (!hash_equals($expectedSig, $providedSig)) {
            return null;
        }

        $rawJson = self::base64UrlDecode($encodedPayload);
        if ($rawJson === null) {
            return null;
        }

        $claims = json_decode($rawJson, true);
        if (!is_array($claims)) {
            return null;
        }

        $exp = (int) ($claims['exp'] ?? 0);
        $jti = (string) ($claims['jti'] ?? '');
        if ($exp <= time() || $jti === '') {
            return null;
        }

        if ($this->isTokenRevoked($jti)) {
            return null;
        }

        return [
            'sub' => (string) ($claims['sub'] ?? ''),
            'email' => (string) ($claims['email'] ?? ''),
            'jti' => $jti,
            'iat' => (int) ($claims['iat'] ?? 0),
            'exp' => $exp,
        ];
    }

    public function revoke(string $token): void
    {
        $claims = $this->verify($token);
        if ($claims === null) {
            return;
        }

        try {
            $stmt = $this->pdo->prepare(
                'INSERT IGNORE INTO revoked_tokens (jti, expires_at) VALUES (:jti, :exp)'
            );
            $stmt->execute([
                ':jti' => $claims['jti'],
                ':exp' => $claims['exp'],
            ]);
            // Prune expired revocation records opportunistically
            $prune = $this->pdo->prepare('DELETE FROM revoked_tokens WHERE expires_at < :now');
            $prune->execute([':now' => time()]);
        } catch (Throwable) {
            // Do not crash logout if revoked_tokens table does not exist yet
        }
    }

    private function isTokenRevoked(string $jti): bool
    {
        try {
            $stmt = $this->pdo->prepare(
                'SELECT 1 FROM revoked_tokens WHERE jti = :jti LIMIT 1'
            );
            $stmt->execute([':jti' => $jti]);
            return $stmt->fetchColumn() !== false;
        } catch (Throwable) {
            return false;
        }
    }

    private static function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function base64UrlDecode(string $data): ?string
    {
        $remainder = strlen($data) % 4;
        if ($remainder > 0) {
            $data .= str_repeat('=', 4 - $remainder);
        }
        $decoded = base64_decode(strtr($data, '-_', '+/'), true);
        return $decoded === false ? null : $decoded;
    }
}

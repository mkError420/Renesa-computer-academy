<?php
declare(strict_types=1);

namespace AldenAdvisory;

use PDO;
use RuntimeException;

/**
 * Hardened PDO MySQL connection factory.
 * Disables emulated prepares so every SQL statement is compiled natively by MySQL
 * with strict parameter binding to prevent SQL injection.
 */
final class Database
{
    private static ?PDO $instance = null;

    /** @var array<string, mixed>|null */
    private static ?array $config = null;

    /**
     * Loads database and application settings from config/database.php or environment variables.
     *
     * @return array<string, mixed>
     */
    public static function config(): array
    {
        if (self::$config !== null) {
            return self::$config;
        }

        $configFile = __DIR__ . '/../config/database.php';
        if (is_file($configFile)) {
            $loaded = require $configFile;
            if (is_array($loaded)) {
                self::$config = $loaded;
                return self::$config;
            }
        }

        self::$config = [
            'host' => getenv('MYSQL_HOST') ?: 'sql112.infinityfree.com',
            'port' => getenv('MYSQL_PORT') ?: '3306',
            'database' => getenv('MYSQL_DATABASE') ?: 'if0_43599884_renesa_computer',
            'username' => getenv('MYSQL_USER') ?: 'if0_43599884',
            'password' => getenv('MYSQL_PASSWORD') !== false ? getenv('MYSQL_PASSWORD') : 'lHnfTn3Ud3',
            'charset' => 'utf8mb4',
            'session_secret' => getenv('SESSION_SECRET') ?: 'b6053406297d49023ced74f80ed2448ff41cce36d1eca38f672e1d80e3c66414',
            'admin_passcode' => getenv('ADMIN_PASSCODE') ?: '',
            'backup_dir' => getenv('BACKUP_DIR') ?: (__DIR__ . '/../backups'),
        ];

        return self::$config;
    }

    public static function connection(): PDO
    {
        if (self::$instance instanceof PDO) {
            return self::$instance;
        }

        $cfg = self::config();
        $host = (string) ($cfg['host'] ?? '127.0.0.1');
        $port = (string) ($cfg['port'] ?? '3306');
        $dbName = (string) ($cfg['database'] ?? '');
        $user = (string) ($cfg['username'] ?? '');
        $password = (string) ($cfg['password'] ?? '');
        $charset = (string) ($cfg['charset'] ?? 'utf8mb4');

        if ($dbName === '' || $user === '') {
            throw new RuntimeException('MySQL database and username configuration are required.');
        }

        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s', $host, $port, $dbName, $charset);

        self::$instance = new PDO($dsn, $user, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_STRINGIFY_FETCHES => false,
        ]);

        return self::$instance;
    }
}

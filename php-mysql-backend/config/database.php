<?php
declare(strict_types=1);

/**
 * MySQL & Session Configuration for cPanel / InfinityFree Hosting.
 * Environment variables take precedence when set; otherwise falls back to
 * the configured database credentials below.
 */
return [
    'host' => getenv('MYSQL_HOST') ?: 'sql112.infinityfree.com',
    'port' => getenv('MYSQL_PORT') ?: '3306',
    'database' => getenv('MYSQL_DATABASE') ?: 'if0_43599884_renesa_computer',
    'username' => getenv('MYSQL_USER') ?: 'if0_43599884',
    'password' => getenv('MYSQL_PASSWORD') !== false ? getenv('MYSQL_PASSWORD') : 'lHnfTn3Ud3',
    'charset' => 'utf8mb4',
    'session_secret' => getenv('SESSION_SECRET') ?: 'b6053406297d49023ced74f80ed2448ff41cce36d1eca38f672e1d80e3c66414',
    'admin_passcode' => getenv('ADMIN_PASSCODE') ?: '',
    'backup_dir' => getenv('BACKUP_DIR') ?: (__DIR__ . '/../backups'),
    'uploads_dir' => getenv('UPLOADS_DIR') ?: (__DIR__ . '/../../uploads'),
];

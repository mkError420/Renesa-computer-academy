<?php
declare(strict_types=1);

/**
 * Public API Entry Point for cPanel / InfinityFree Web Root.
 * Delegates all /api/* traffic to the protected backend front controller.
 */
require_once __DIR__ . '/../backend/public/index.php';

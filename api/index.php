<?php
declare(strict_types=1);

/**
 * Front controller for /api/*. Deployed to <document root>/api/index.php.
 * The application code (src/, vendor/, config) lives OUTSIDE the document root; SS_APP_ROOT
 * (or the default below) points to it.
 */

$appRoot = getenv('SS_APP_ROOT') ?: dirname(__DIR__, 2);
if (is_file(__DIR__ . '/app-root.php')) {
    // Optional file written at deploy time that returns the absolute app root path.
    $appRoot = require __DIR__ . '/app-root.php';
}
// Before the backend is installed (or if its config is missing) answer cleanly instead of with a PHP fatal error.
$unavailable = static function (): void {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('Retry-After: 300');
    echo '{"error":{"code":"unavailable","message":"Online booking is being set up. Please call (401) 658-6708 to book."}}';
};
if (!is_file($appRoot . '/bootstrap.php')) {
    $unavailable();
    return;
}
require $appRoot . '/bootstrap.php';

try {
    $app = new SanchezServices\App(SanchezServices\Config::load());
} catch (Throwable) {
    $unavailable();
    return;
}
$kernel = new SanchezServices\Http\Kernel($app);
$kernel->emit($kernel->handle(SanchezServices\Http\Request::fromGlobals()));

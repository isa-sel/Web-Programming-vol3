<?php

declare(strict_types=1);

require_once __DIR__ . '/../../utils/Logger.php';

/**
 * REQUEST LOGGING middleware - writes EVERY request to backend/logs/info.log:
 *
 *     [2026-12-06 14:05:12] INFO GET /teams 200 user=2 role=manager 35ms
 *
 * Registered once in index.php with Flight::before('start', ...).
 *
 * Why a shutdown function? The status code is known only at the very END of the request,
 * and some answers stop the script early. PHP runs shutdown functions in every case.
 * The log line never contains the request body, so no password or token is ever written.
 */
class RequestLogMiddleware
{
    public function before(): void
    {
        $start = microtime(true);

        register_shutdown_function(function () use ($start) {
            $request = Flight::request();
            $user = Flight::has('user') ? Flight::get('user') : null;

            Logger::info(sprintf(
                '%s %s %d user=%s role=%s %dms',
                $request->method,
                parse_url($request->url, PHP_URL_PATH),
                http_response_code(),
                $user['id'] ?? '-',
                $user['role'] ?? '-',
                round((microtime(true) - $start) * 1000)
            ));
        });
    }
}

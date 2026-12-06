<?php

declare(strict_types=1);

require_once __DIR__ . '/../../utils/Logger.php';
require_once __DIR__ . '/../../utils/exceptions.php';

/**
 * ERROR HANDLING middleware - catches every exception that a route or service did not handle.
 *
 * Registered once in index.php:
 *     Flight::map('error', [$errorHandler, 'handle']);
 *
 *  - HttpException (thrown on purpose by a service or middleware) -> its own status and message
 *  - anything else (PDOException, a bug)                         -> 500 with a GENERAL message
 *  - rejected requests (401, 403), unknown URLs (404) and 500 are written to backend/logs/error.log
 *  - the client NEVER sees a stack trace, an SQL query or a file path
 */
class ErrorMiddleware
{
    public function handle(Throwable $e): void
    {
        if ($e instanceof HttpException) {
            $status = $e->get_status();
            $message = $e->getMessage();
            if (in_array($status, [401, 403], true)) {
                $this->log($status, $message); // rejected requests
            }
        } else {
            $status = 500;
            $message = 'Something went wrong on the server. Please try again later.';
            // The full details go only to OUR log: class, message, file and line
            $this->log($status, sprintf(
                '%s: %s (%s:%d)',
                get_class($e),
                $e->getMessage(),
                basename($e->getFile()),
                $e->getLine()
            ));
        }

        $this->send_json($status, ['error' => $message]);
    }

    /** A URL that matches no route. */
    public function not_found(): void
    {
        $this->log(404, 'Endpoint not found.');
        $this->send_json(404, ['error' => 'Endpoint not found.']);
    }

    /** A URL that exists, but not with this HTTP method (e.g. PUT /teams). */
    public function method_not_allowed($route): void
    {
        $allowed = implode(', ', $route->methods);
        Flight::response()->header('Allow', $allowed);
        $this->send_json(405, ['error' => "Method not allowed. Allowed methods: $allowed."]);
    }

    private function log(int $status, string $message): void
    {
        $request = Flight::request();
        $user = Flight::has('user') ? Flight::get('user') : null;

        Logger::error(sprintf(
            '%s %s %d user=%s role=%s %s',
            $request->method,
            parse_url($request->url, PHP_URL_PATH),
            $status,
            $user['id'] ?? '-',
            $user['role'] ?? '-',
            $message
        ));
    }

    private function send_json(int $status, array $body): void
    {
        Flight::response()
            ->clearBody()
            ->status($status)
            ->header('Content-Type', 'application/json; charset=utf-8')
            ->write(json_encode($body, JSON_UNESCAPED_UNICODE))
            ->send();
    }
}

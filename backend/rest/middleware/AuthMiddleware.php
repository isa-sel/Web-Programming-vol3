<?php

declare(strict_types=1);

require_once __DIR__ . '/../../utils/exceptions.php';
require_once __DIR__ . '/../dao/BaseDao.php';

use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

/**
 * AUTHENTICATION middleware - "who are you?"
 *
 * Registered once for the whole group of protected routes in index.php,
 * or on a single route with ->addMiddleware(new AuthMiddleware()).
 * FlightPHP calls before() BEFORE the route function runs.
 *
 *  - no token, a changed token or an expired token -> 401 (UnauthorizedException)
 *  - a valid token -> the user from the token is stored in Flight::get('user')
 */
class AuthMiddleware
{
    public function before($params): void
    {
        BaseDao::loadConfig();

        $token = $this->read_token();
        if ($token === null) {
            throw new UnauthorizedException('Missing authentication token.');
        }

        try {
            $decoded = JWT::decode($token, new Key(Config::JWT_SECRET(), 'HS256'));
        } catch (ExpiredException $e) {
            throw new UnauthorizedException('Your session has expired. Please log in again.');
        } catch (Throwable $e) {
            throw new UnauthorizedException('Invalid authentication token.');
        }

        // Every route can now trust Flight::get('user')['id'] and Flight::get('user')['role']
        Flight::set('user', (array) $decoded->user);
    }

    /** Header format: "Authorization: Bearer <token>" */
    private function read_token(): ?string
    {
        $header = Flight::request()->getHeader('Authorization');
        if (!$header) {
            // Apache (XAMPP) sometimes moves the header to this variable, see backend/.htaccess
            $header = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        }
        if (preg_match('/^Bearer\s+(\S+)$/i', (string) $header, $matches)) {
            return $matches[1];
        }

        return null;
    }
}

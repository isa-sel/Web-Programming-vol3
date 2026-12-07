<?php

declare(strict_types=1);

/*
 * Entry point of the REST API:
 *
 *   request -> middleware -> route -> service -> DAO -> MySQL
 */
require __DIR__ . '/vendor/autoload.php'; // FlightPHP, swagger-php and firebase/php-jwt (installed by Composer)

require_once __DIR__ . '/utils/exceptions.php';
require_once __DIR__ . '/utils/Logger.php';
require_once __DIR__ . '/utils/Roles.php';
require_once __DIR__ . '/rest/services/RoleService.php';
require_once __DIR__ . '/rest/services/UserService.php';
require_once __DIR__ . '/rest/services/TeamService.php';
require_once __DIR__ . '/rest/services/PlayerService.php';
require_once __DIR__ . '/rest/services/VenueService.php';
require_once __DIR__ . '/rest/services/MatchService.php';
require_once __DIR__ . '/rest/services/StandingService.php';
require_once __DIR__ . '/rest/services/WeatherService.php';
require_once __DIR__ . '/rest/services/AuthService.php';

require_once __DIR__ . '/rest/middleware/AuthMiddleware.php';
require_once __DIR__ . '/rest/middleware/RoleMiddleware.php';
require_once __DIR__ . '/rest/middleware/RequestLogMiddleware.php';
require_once __DIR__ . '/rest/middleware/ErrorMiddleware.php';

// Register every service ONCE; routes call e.g. Flight::team_service()
Flight::register('role_service', 'RoleService');
Flight::register('user_service', 'UserService');
Flight::register('team_service', 'TeamService');
Flight::register('player_service', 'PlayerService');
Flight::register('venue_service', 'VenueService');
Flight::register('match_service', 'MatchService');
Flight::register('standing_service', 'StandingService');
Flight::register('weather_service', 'WeatherService');
Flight::register('auth_service', 'AuthService');

/* ---------- Global middleware ---------- */

// 1. Request logging: every request -> backend/logs/info.log
$requestLogger = new RequestLogMiddleware();
Flight::before('start', function () use ($requestLogger) {
    $requestLogger->before();
});

// 2. Error handling: every exception -> {"error": "..."} with its status code (+ backend/logs/error.log)
$errorHandler = new ErrorMiddleware();
Flight::map('error', [$errorHandler, 'handle']);
Flight::map('notFound', [$errorHandler, 'not_found']);
Flight::map('methodNotFound', [$errorHandler, 'method_not_allowed']);

/* ---------- Public routes (no token needed) ---------- */

Flight::route('GET /', function () {
    Flight::json(['app' => 'Rukometni Centar API', 'message' => 'The backend is running.', 'docs' => 'public/v1/docs/']);
});
require_once __DIR__ . '/rest/routes/AuthRoutes.php';

/* ---------- Protected routes ----------
 * AuthMiddleware runs before EVERY route in this group: written once, impossible to forget (401).
 * Routes that change data also have ->addMiddleware(new RoleMiddleware([...])) in their file (403).
 * Group middleware runs first, so a request without a token always gets 401, never 403.
 */
Flight::group('', function () {
    require_once __DIR__ . '/rest/routes/RoleRoutes.php';
    require_once __DIR__ . '/rest/routes/UserRoutes.php';
    require_once __DIR__ . '/rest/routes/TeamRoutes.php';
    require_once __DIR__ . '/rest/routes/PlayerRoutes.php';
    require_once __DIR__ . '/rest/routes/VenueRoutes.php';
    require_once __DIR__ . '/rest/routes/MatchRoutes.php';
    require_once __DIR__ . '/rest/routes/StandingRoutes.php';
}, [new AuthMiddleware()]);

Flight::start(); // always the LAST line

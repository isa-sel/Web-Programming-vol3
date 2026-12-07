<?php

declare(strict_types=1);

require_once __DIR__ . '/../../utils/exceptions.php';
require_once __DIR__ . '/../../utils/Roles.php';

/**
 * AUTHORIZATION middleware - "are you allowed to do this?"
 *
 * Reusable for any route and any roles, e.g.
 *     Flight::route('DELETE /teams/@id', ...)->addMiddleware(new RoleMiddleware([Roles::ADMIN, Roles::MANAGER]));
 *
 * It runs AFTER AuthMiddleware (group middleware runs first), so Flight::get('user') is already set
 * and a request without a token always gets 401, never 403.
 * The wrong role -> 403 Forbidden: the user IS logged in, but not allowed.
 */
class RoleMiddleware
{
    private array $allowedRoles;

    public function __construct(array $allowedRoles)
    {
        $this->allowedRoles = $allowedRoles;
    }

    public function before($params): void
    {
        $user = Flight::has('user') ? Flight::get('user') : null;
        if (!in_array($user['role'] ?? null, $this->allowedRoles, true)) {
            throw new ForbiddenException('You do not have permission to do this.');
        }
    }
}

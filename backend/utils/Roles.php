<?php

declare(strict_types=1);

/**
 * The user roles. They must match the `name` column of the roles table.
 *
 *   admin   - full access to every entity
 *   manager - manages teams and matches, reads everything else
 *   user    - reads the league data and edits only their own profile
 */
class Roles
{
    public const ADMIN = 'admin';
    public const MANAGER = 'manager';
    public const USER = 'user';

    public static function all(): array
    {
        return [self::ADMIN, self::MANAGER, self::USER];
    }
}

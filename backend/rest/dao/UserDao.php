<?php

declare(strict_types=1);

require_once __DIR__ . '/BaseDao.php';

final class UserDao extends BaseDao
{
    protected string $table = 'users';
    protected array $columns = [
        'id',
        'first_name',
        'last_name',
        'email',
        'password_hash',
        'role_id',
        'is_active',
        'created_at',
    ];
    protected array $writableColumns = [
        'first_name',
        'last_name',
        'email',
        'password_hash',
        'role_id',
        'is_active',
    ];
    protected array $defaultColumns = [
        'id',
        'first_name',
        'last_name',
        'email',
        'role_id',
        'is_active',
        'created_at',
    ];

    public function get_all(?array $columns = null): array
    {
        if ($columns !== null && in_array('password_hash', $columns, true)) {
            throw new InvalidArgumentException('User lists must not include password hashes.');
        }

        return parent::get_all($columns);
    }

    public function get_by_email(string $email): ?array
    {
        $sql = sprintf(
            'SELECT %s FROM `%s` WHERE `email` = :email',
            $this->quoteColumns($this->columns),
            $this->table
        );

        return $this->query_unique($sql, ['email' => $email]);
    }

    public function count_by_role(int $roleId): int
    {
        return $this->count_where(['role_id' => $roleId]);
    }

    /**
     * For login only: the user WITH the password hash and the name of the role,
     * so the password can be checked and the role can be put into the token.
     */
    public function get_for_login(string $email): ?array
    {
        $sql = 'SELECT u.id, u.first_name, u.last_name, u.email, u.password_hash, u.role_id,
                       u.is_active, u.created_at, r.name AS role
                FROM users u
                JOIN roles r ON r.id = u.role_id
                WHERE u.email = :email';

        return $this->query_unique($sql, ['email' => $email]);
    }

    /** One user with the name of the role, WITHOUT the password hash (for the profile and the token). */
    public function get_with_role(int $id): ?array
    {
        $sql = 'SELECT u.id, u.first_name, u.last_name, u.email, u.role_id,
                       u.is_active, u.created_at, r.name AS role
                FROM users u
                JOIN roles r ON r.id = u.role_id
                WHERE u.id = :id';

        return $this->query_unique($sql, ['id' => $id]);
    }
}

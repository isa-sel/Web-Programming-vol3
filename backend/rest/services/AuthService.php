<?php

declare(strict_types=1);

require_once __DIR__ . '/UserService.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../../utils/Logger.php';
require_once __DIR__ . '/../../utils/Roles.php';

use Firebase\JWT\JWT;

/**
 * Registration, login and the profile of the logged-in user.
 *
 * Login checks the password against the bcrypt hash and returns a JWT.
 * The client sends the token with every request ("Authorization: Bearer <token>")
 * and AuthMiddleware checks it before a protected route runs.
 */
class AuthService
{
    private $userService;
    private $userDao;

    public function __construct($userService = null, $userDao = null)
    {
        BaseDao::loadConfig(); // Config::JWT_SECRET() and Config::JWT_EXPIRATION()
        $this->userService = $userService ?? new UserService();
        $this->userDao = $userDao ?? new UserDao();
    }

    /** Create an account with the role "user" and log the new user in right away. */
    public function register(array $data): array
    {
        $this->require_text($data, ['first_name', 'last_name', 'email', 'password']);
        if (isset($data['password_confirm']) && $data['password_confirm'] !== $data['password']) {
            throw new ValidationException('Passwords do not match.');
        }

        // Rule: everybody who registers is a USER - a client can never register as admin or manager
        $data['role_id'] = null;   // UserService::add() then uses its default role, "user"
        $data['is_active'] = null; // and a new account is always active
        $user = $this->userService->add($data); // validates, checks the unique e-mail, hashes the password
        $user = $this->userService->get_with_role($user['id']);

        Logger::info("REGISTER user={$user['id']} role={$user['role']}");

        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    public function login(array $data): array
    {
        $this->require_text($data, ['email', 'password']);
        $email = strtolower(trim($data['email']));
        $password = $data['password'];

        $user = $this->userDao->get_for_login($email);

        // The same message for "unknown e-mail" and "wrong password": an attacker must not learn which e-mails exist
        if ($user === null || !password_verify($password, $user['password_hash'])) {
            Logger::error("LOGIN FAILED email=$email");
            throw new UnauthorizedException('Invalid email or password.');
        }
        if ((int) $user['is_active'] !== 1) {
            Logger::error("LOGIN FAILED (deactivated) user={$user['id']}");
            throw new UnauthorizedException('This account is deactivated. Please contact an administrator.');
        }

        unset($user['password_hash']); // never send the hash to the client
        Logger::info("LOGIN user={$user['id']} role={$user['role']}");

        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    /** The logged-in user's own account. The id always comes from the token, never from the request. */
    public function get_profile($userId): array
    {
        return $this->userService->get_with_role($userId);
    }

    /** Users may change their own name and password - NOT their e-mail, role or active state. */
    public function update_profile($userId, array $data): array
    {
        $current = $this->userService->get_with_role($userId);
        $password = $data['password'] ?? null;
        if ($password !== null && $password !== '' && ($data['password_confirm'] ?? null) !== $password) {
            throw new ValidationException('Passwords do not match.');
        }

        $this->userService->update($userId, [
            'first_name' => $data['first_name'] ?? $current['first_name'],
            'last_name' => $data['last_name'] ?? $current['last_name'],
            'email' => $current['email'],
            'role_id' => $current['role_id'],
            'is_active' => $current['is_active'],
            'password' => $password,
        ]);
        Logger::info("PROFILE UPDATED user=$userId");

        // The old token still carries the old name, so the client gets a new one.
        $user = $this->userService->get_with_role($userId);
        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    /**
     * A JWT has three parts: header.payload.signature.
     * The payload is only Base64 encoded - anybody can READ it - so it never contains a password or a hash.
     * The signature, made with JWT_SECRET, proves that this server created the token and nobody changed it.
     */
    private function create_token(array $user): string
    {
        $payload = [
            'user' => [
                'id' => (int) $user['id'],
                'email' => $user['email'],
                'first_name' => $user['first_name'],
                'last_name' => $user['last_name'],
                'role' => $user['role'],
            ],
            'iat' => time(),                              // issued at
            'exp' => time() + Config::JWT_EXPIRATION(),   // expires
        ];

        return JWT::encode($payload, Config::JWT_SECRET(), 'HS256');
    }

    /** The fields are required and must be text: an array or a number in the JSON body is a 400, not a 500. */
    private function require_text(array $data, array $fields): void
    {
        foreach ($fields as $field) {
            if (isset($data[$field]) && !is_string($data[$field])) {
                throw new ValidationException("Field '$field' must be text.");
            }
        }
        Validator::required($data, $fields);
    }
}

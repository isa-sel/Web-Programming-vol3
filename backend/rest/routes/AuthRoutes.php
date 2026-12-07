<?php

declare(strict_types=1);

/*
 * Authentication.
 * register and login are PUBLIC (a visitor has no token yet);
 * /auth/me needs a valid token, so these two routes get AuthMiddleware themselves.
 */

/** Body: { "first_name": "Ena", "last_name": "Begić", "email": "ena@example.com", "password": "Rukomet2026", "password_confirm": "Rukomet2026" } */
Flight::route('POST /auth/register', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->register($data), 201);
});

/** Body: { "email": "admin@rukometnicentar.com", "password": "..." } */
Flight::route('POST /auth/login', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->login($data));
});

/* The profile of the logged-in user: the id comes from the token, never from the URL or the body */
Flight::route('GET /auth/me', function () {
    Flight::json(Flight::auth_service()->get_profile(Flight::get('user')['id']));
})->addMiddleware(new AuthMiddleware());

/** Body: { "first_name": "Amir", "last_name": "Kovač", "password": "NewPass2026", "password_confirm": "NewPass2026" } */
Flight::route('PUT /auth/me', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->update_profile(Flight::get('user')['id'], $data));
})->addMiddleware(new AuthMiddleware());

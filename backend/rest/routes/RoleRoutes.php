<?php

declare(strict_types=1);

/* Role management is for admins only. */

Flight::route('GET /roles', function () {
    Flight::json(Flight::role_service()->get_all());
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('GET /roles/@id:[0-9]+', function ($id) {
    Flight::json(Flight::role_service()->get_by_id($id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

/** Body: { "name": "editor", "description": "Can edit match results" } */
Flight::route('POST /roles', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::role_service()->add($data), 201);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('PUT /roles/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::role_service()->update($id, $data));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('DELETE /roles/@id:[0-9]+', function ($id) {
    Flight::role_service()->delete($id);
    Flight::json(['message' => 'Role deleted.']);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

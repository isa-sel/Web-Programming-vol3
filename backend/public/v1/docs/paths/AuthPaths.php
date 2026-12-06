<?php

use OpenApi\Attributes as OA;

/* Documents backend/rest/routes/AuthRoutes.php and the health route GET / in backend/index.php */
class AuthPaths
{
    #[OA\Get(
        path: '/',
        tags: ['auth'],
        summary: 'Check that the backend is running (public)',
        security: [],
        responses: [
            new OA\Response(response: 200, description: 'The backend is running', content: new OA\JsonContent(
                properties: [
                    new OA\Property(property: 'app', type: 'string', example: 'Rukometni Centar API'),
                    new OA\Property(property: 'message', type: 'string', example: 'The backend is running.'),
                    new OA\Property(property: 'docs', type: 'string', example: 'public/v1/docs/')
                ]
            ))
        ]
    )]
    public function getHealth()
    {
    }

    #[OA\Post(
        path: '/auth/register',
        tags: ['auth'],
        summary: 'Create an account with the role "user" and log in (public)',
        description: 'A role sent by the client is ignored: every new account is a "user".',
        security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/RegisterInput')),
        responses: [
            new OA\Response(response: 201, description: 'The new user and a token', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError')
        ]
    )]
    public function postRegister()
    {
    }

    #[OA\Post(
        path: '/auth/login',
        tags: ['auth'],
        summary: 'Log in with e-mail and password (public)',
        description: 'Copy the token from the answer, click Authorize at the top and paste it (without the word Bearer).',
        security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/LoginInput')),
        responses: [
            new OA\Response(response: 200, description: 'The user and a token', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(
                response: 401,
                description: 'Wrong e-mail or password, or a deactivated account',
                content: new OA\JsonContent(ref: '#/components/schemas/Error', example: ['error' => 'Invalid email or password.'])
            ),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError')
        ]
    )]
    public function postLogin()
    {
    }

    #[OA\Get(
        path: '/auth/me',
        tags: ['auth'],
        summary: 'The profile of the logged-in user',
        responses: [
            new OA\Response(response: 200, description: 'The logged-in user', content: new OA\JsonContent(ref: '#/components/schemas/UserWithRole')),
            new OA\Response(response: 401, ref: '#/components/responses/Unauthorized'),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError')
        ]
    )]
    public function getMe()
    {
    }

    #[OA\Put(
        path: '/auth/me',
        tags: ['auth'],
        summary: 'Change the own name and password',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/ProfileInput')),
        responses: [
            new OA\Response(response: 200, description: 'The updated user and a new token that carries the new name', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(response: 401, ref: '#/components/responses/Unauthorized'),
            new OA\Response(response: 500, ref: '#/components/responses/ServerError')
        ]
    )]
    public function putMe()
    {
    }
}

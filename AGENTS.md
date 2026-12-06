# AGENTS.md

## Project description
This project is a handball league management web application built with PHP, MySQL, JavaScript, and Bootstrap. The goal is to create a responsive single-page application for managing clubs, players, matches, standings, venues, and users.

## Tech stack
- PHP
- FlightPHP (REST routing, installed with Composer)
- swagger-php and Swagger UI (OpenAPI documentation)
- MySQL
- PDO
- JavaScript
- Bootstrap
- HTML/CSS
- REST API architecture

## App purpose
The application should allow users to:
- browse and manage teams
- manage players and their team assignments
- view and create matches
- track standings and league results
- manage venues
- register and log in as different user roles
- use the app through a mobile-friendly single-page interface

## Project structure
```text
frontend/
  index.html           libraries (CDN), then utils, page scripts and app.js
  assets/
    css/
    images/
    js/
      app.js           spapp routes, login guard, role classes on <body>
      pages/           one XxxPage object per view (xxx-page.js)
  views/               markup only, no data
  services/            empty until Milestone 5 (frontend MVC)
  utils/
    config.js          Constants (API_BASE_URL, role names, token key)
    auth.js            token storage, decoded user, role checks, logout
    rest-client.js     the only $.ajax; Authorization header, 401/403 handling
    utils.js           escaping, forms, DataTables, modals, dates, labels

backend/
  index.php            FlightPHP entry point: services, error handler, routes, Flight::start()
  .htaccess
  composer.json
  composer.lock
  vendor/              installed by Composer, never committed
  config/
    config.example.php
  utils/
    exceptions.php     HttpException and its 400/401/403/404/503 children
    Validator.php      reusable validation methods
    Logger.php         writes backend/logs/info.log and error.log
    Roles.php          the role names: admin, manager, user
  public/
    v1/docs/
      index.html       Swagger UI
      swagger.php      generates the OpenAPI JSON
      doc_setup.php    API info and schemas
      paths/           one XxxPaths.php per routes file
  rest/
    routes/            one XxxRoutes.php per entity
    services/          BaseService.php, one XxxService.php per entity, WeatherService.php, test.php
    dao/
      BaseDao.php
      RoleDao.php
      UserDao.php
      TeamDao.php
      PlayerDao.php
      VenueDao.php
      MatchDao.php
      StandingDao.php
    middleware/
      AuthMiddleware.php        JWT check, 401; puts the user in Flight::get('user')
      RoleMiddleware.php        role check, 403
      RequestLogMiddleware.php  one info.log line per request
      ErrorMiddleware.php       JSON error answers; logs 401/403/404/500
  logs/

database/
  rukometni_centar.sql

docs/
  AI_LOG.md
  ERD.md

README.md
.gitignore
```

## Architecture rules
1. Frontend must contain only HTML, CSS, and JavaScript.
2. Backend must contain PHP logic only.
3. No mixing frontend and backend code in the same files.
4. Use REST API endpoints for all data access.
5. Use PDO for database queries.
6. Use FlightPHP for API routing.
7. Keep code modular and reusable.
8. Store secrets and credentials in a local config file that is not committed to GitHub.
9. Requests go route -> service -> DAO -> database. Routes never call DAO classes or write SQL; only services call DAOs, and services never write SQL.
10. Every business rule lives in a service. A broken rule throws an exception from `backend/utils/exceptions.php`; routes contain no try/catch, the error handler in `backend/index.php` turns every exception into `{"error": "..."}` with its status code.
11. Values the server calculates (standings `played` and `points`, password hashes) are never taken from the request.
12. Every route has exactly one matching OpenAPI operation in `backend/public/v1/docs/paths/`; change both in the same commit.
13. The external API (Open-Meteo weather) is called only from `WeatherService`, with a timeout; failures are logged and answered with 503.
14. Only `GET /`, `POST /auth/register` and `POST /auth/login` are public. All other routes are inside the `Flight::group` with `AuthMiddleware` in `backend/index.php`; `/auth/me` adds `AuthMiddleware` itself. Write routes add `RoleMiddleware` with the allowed roles from `Roles`.
15. The current user always comes from the token (`Flight::get('user')`), never from the request body. Registration always gives the `user` role, and `/auth/me` can change only the own name and password.
16. Frontend: only `rest-client.js` calls `$.ajax`; pages never build the `Authorization` header themselves. Hiding a button by role (`.admin-only`, `.staff-only`, `.member-only`, `.guest-only`) is only convenience, and the backend must still check every permission.
17. Every value from the API that is put into HTML goes through `Utils.escape`. Element ids must be unique across `index.html` and all views, because spapp loads every view into the same page.

## Naming conventions
- JavaScript: camelCase
- PHP: PascalCase for classes (TeamService, TeamDao; files are named after the class), camelCase for variables and properties, snake_case for DB fields
- PHP methods: the CRUD and finder methods of DAOs and services use snake_case as in the course labs (`get_all`, `get_by_id`, `get_by_team`); connection and internal helpers use camelCase (`getConnection`, `loadConfig`)
- SQL tables: snake_case
- Files: descriptive lowercase names
- Routes: lowercase and explicit

## Database expectations
The project should have at least 5 entities such as:
- users
- roles
- teams
- players
- matches
- venues
- standings

Every entity supports CRUD through the REST API (Milestone 3).

Milestone 2 database schema and seed data live in `database/rukometni_centar.sql`. Table DAOs extend `backend/rest/dao/BaseDao.php`; database credentials are read from the configuration class in `backend/config/config.example.php` or a private local `backend/config/config.php`.

Milestone 3 services extend `backend/rest/services/BaseService.php`, receive their DAOs in the constructor and are registered once in `backend/index.php` (`Flight::register`). Do not change the database schema without asking first.

## Authentication and authorization
- JWT must be used for authentication/authorization.
- At least two user roles must exist.
- Protected routes must validate tokens and enforce role-based access.
- Roles (Milestone 4): `admin` has full access; `manager` adds, edits and deletes teams and matches; `user` only reads. Users, roles, players, venues and standings are changed only by admins. Every logged-in user can read and change their own name and password through `/auth/me`.
- `JWT_SECRET` and `JWT_EXPIRATION` come from the configuration class; the real secret lives only in the private `backend/config/config.php`.

## API and documentation requirements
- The backend API must be documented using OpenAPI/Swagger.
- AJAX requests should be used for frontend communication.
- The frontend must be fully connected to the backend by the end of Milestone 4.

## External API requirement
At least one third-party external API must be integrated and used in a meaningful UI feature. The integration must gracefully handle failures and log all relevant errors.

## Logging requirements
- Info logs must record requests, successful login/register events, and external API usage.
- Error logs must record failed authentication, rejected access, database issues, and API failures.

## AI usage rules
- AI tools may be used only in a controlled and documented way.
- Every milestone must include updated AI documentation.
- If AI is not used, that must be clearly stated in AI_LOG.md.
- You must understand and be able to explain every part of the generated code.

## Final instructions for coding assistants
- Follow the architecture and folder structure exactly.
- Keep the frontend static before the API is connected.
- Do not hardcode data where database-backed data is expected.
- Do not commit secrets or credentials.
- Validate the code before finishing a task.
- If a suggestion conflicts with the project requirements, prefer the project requirements.

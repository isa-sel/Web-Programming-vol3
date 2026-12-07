# Rukometni Centar

Rukometni Centar is a single-page web application for managing a handball league. The platform allows users to track clubs, players, fixtures, standings, venues, and user login/registration flows in a clean and responsive interface.

## Project overview

This project is being developed as a PHP + JavaScript + MySQL application with a REST API backend (FlightPHP) and a mobile-friendly frontend. The backend has three layers: routes receive HTTP requests and answer with JSON, services check the input and the business rules, and DAOs run the SQL with PDO. Middleware in front of the routes checks the JWT token and the user's role. The frontend is a jQuery single-page application that gets all of its data from the API with AJAX.

## Entities and relationships

The main application entities are:

- Users
  - stores user account data and role assignment
- Roles
  - identifies access levels such as admin and regular user
- Teams
  - each team belongs to a city and has a category
- Players
  - each player belongs to a team and has a position and jersey number
- Matches
  - each match is played between two teams in a venue on a date/time
- Venues
  - each venue has a capacity and address
- Standings
  - stores season statistics for teams

Relationship summary:

- One user has one role
- One team has many players
- One match has two teams
- One venue hosts many matches
- One team has many standings records across seasons

## Roles and sample accounts

The database seed includes three roles and these sample accounts. Passwords are stored as bcrypt hashes.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@rukometnicentar.com` | `admin123` |
| Manager | `manager@rukometnicentar.com` | `manager123` |
| User | `user@rukometnicentar.com` | `user123` |

Everyone who registers through `POST /auth/register` gets the `user` role; only an admin can change a role.

What each role may do (enforced by the backend; the frontend only hides the buttons):

| | Admin | Manager | User |
|---|---|---|---|
| Read teams, players, matches, venues, standings, weather | yes | yes | yes |
| Add, edit, delete teams and matches | yes | yes | no |
| Add, edit, delete players, venues and standings | yes | no | no |
| Manage users and roles (`/users`, `/roles`) | yes | no | no |
| Read and change the own name and password (`/auth/me`) | yes | yes | yes |

Without a valid token the API answers 401; with a token whose role is not allowed it answers 403.

## Local setup

1. Import `database/rukometni_centar.sql` into MySQL. It creates the `rukometni_centar` database, all seven tables, and sample rows. When you import it from the command line, use UTF-8, e.g. `mysql -u root --default-character-set=utf8mb4 < database/rukometni_centar.sql`.
2. Install the PHP packages (FlightPHP, swagger-php and firebase/php-jwt) with [Composer](https://getcomposer.org) in the `backend` folder: `cd backend` and `composer install`. The `vendor/` folder is not committed.
3. Copy `backend/config/config.example.php` to `backend/config/config.php` and put your own long random string in `JWT_SECRET` (at least 32 characters, for example the output of `php -r "echo bin2hex(random_bytes(32));"`). The example file only has a placeholder secret. `JWT_EXPIRATION` is the token lifetime in seconds (24 hours by default).
4. Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` in the environment or local config.

`backend/config/config.php` is a private local override and must not be committed. The example configuration provides local development defaults.

5. Start Apache and MySQL in XAMPP. With the project in `htdocs/Web-Programming-vol-3`, the application runs at `http://localhost/Web-Programming-vol-3/frontend/`, the API at `http://localhost/Web-Programming-vol-3/backend/` and the Swagger documentation at `http://localhost/Web-Programming-vol-3/backend/public/v1/docs/`.

The schema contains roles, users, teams, players, venues, matches, and standings. Foreign keys connect users to roles, players and standings to teams, and matches to their home team, away team, and venue. Unique and check constraints enforce account, roster, fixture, and standings integrity.

The DAO layer provides prepared-statement CRUD operations through `BaseDao` and a table-specific DAO for each entity. The user list excludes password hashes; user lookup by email is intended for authentication code.

Run the DAO smoke tests after importing the database and configuring MySQL:

```powershell
php backend/rest/dao/test.php
```

Run the service tests, which try to break every business rule and delete everything they add:

```powershell
php backend/rest/services/test.php
```

## REST API

### Authentication

| Method | URL | Token | Answer |
|---|---|---|---|
| POST | `/auth/register` | no | 201 with `{user, token}`, or 400 |
| POST | `/auth/login` | no | 200 with `{user, token}`, or 401 |
| GET | `/auth/me` | yes | 200, the own account |
| PUT | `/auth/me` | yes | 200 with `{user, token}`; only `first_name`, `last_name` and `password` (+ `password_confirm`) can change |

The token is a JWT (HS256) that is valid for 24 hours. Its payload holds the user's id, e-mail, name and role, never a password. Every other endpoint (all except `GET /`, register and login) needs the header `Authorization: Bearer <token>`. The middleware classes are in `backend/rest/middleware/`: `AuthMiddleware` (401), `RoleMiddleware` (403), `RequestLogMiddleware` and `ErrorMiddleware`. In Swagger UI, log in with `POST /auth/login`, copy the token, click **Authorize** and paste it.

### Entities

Every entity has the same five endpoints, for example for teams:

| Method | URL | Answer |
|---|---|---|
| GET | `/teams` | 200, all teams |
| GET | `/teams/{id}` | 200, or 404 |
| POST | `/teams` | 201 with the created team, or 400 |
| PUT | `/teams/{id}` | 200 with the updated team, 400 or 404 |
| DELETE | `/teams/{id}` | 200, 400 (a rule forbids it) or 404 |

The resources are `roles`, `users`, `teams`, `players`, `venues`, `matches` and `standings`. Additional endpoints:

- `GET /teams/{id}/players` and `GET /teams/{id}/matches`
- `GET /players/with-team` (players with the name and city of their team)
- `GET /standings?season=2026-2027` (the table of one season, ordered by position)
- `GET /matches/{id}/weather` (external API, see below)

Every error has the shape `{"error": "..."}`. Unexpected errors answer 500 with a general message; the details are written only to `backend/logs/error.log`.

### Logs

`backend/logs/` is not committed.

- `info.log`: every request (method, path, status, user, role, duration), successful logins and registrations, profile changes, and the calls to the weather API
- `error.log`: failed logins, missing, invalid or expired tokens (401), rejected access (403), unknown URLs (404), database and other server errors (500), and weather API failures

Main business rules (in `backend/rest/services`): unique role names, team names, venue names and user e-mails; passwords of at least 8 characters with a letter and a number, stored only as bcrypt hashes; jersey numbers 1-99 and unique within a team; a match between two different existing teams, with scores only when it is completed; a new scheduled match must be in the future; standings `played` and `points` (2 per win, 1 per draw) are calculated by the server; roles, teams and venues that are still in use cannot be deleted.

## External API

The weather feature uses [Open-Meteo](https://open-meteo.com), which needs no API key:

1. the Geocoding API finds the coordinates of the venue city of a match;
2. the Forecast API returns the hourly weather of the match day, and the hour of the throw-off is returned by `GET /matches/{id}/weather`.

It works for matches from 92 days ago to 15 days ahead. Every call has a timeout (5 seconds by default, `WEATHER_TIMEOUT_SECONDS`), every call is written to `backend/logs/info.log`, and every failure to `backend/logs/error.log`; the endpoint then answers 503 with a friendly message and the rest of the API keeps working. On the Matches page every match has a weather button. It opens a window with the temperature, conditions, chance of rain, precipitation and wind; when the API fails or the date is out of range, the window shows the error message instead.

## Frontend

The frontend follows Lab 10 and uses jQuery, the spapp router, Bootstrap 4, DataTables, toastr and blockUI (from CDNs):

- `frontend/utils/config.js`: `Constants.API_BASE_URL`, computed from the page address, plus the role names
- `frontend/utils/auth.js`: saves the token in `localStorage`, decodes the user from it, and answers role questions (`isAdmin`, `canManage`) and logout
- `frontend/utils/rest-client.js`: the only place with `$.ajax`. It adds the `Authorization` header; on 401 it logs the user out and opens the login page, and on 403 it shows a message.
- `frontend/utils/utils.js`: escaping, form helpers, DataTables, modals, dates and the Bosnian labels
- `frontend/assets/js/pages/*-page.js`: one object per view with `init`, `load`, `render`, `save` and `remove`
- `frontend/assets/js/app.js`: spapp routes. It opens the login page for guests and keeps non-admins out of the Users page. It also puts the role class on `<body>`, which hides the buttons a role may not use.

The views in `frontend/views/` contain only markup; every number, card and table row comes from the API.

## Repository structure

```text
frontend/
  index.html
  assets/
    css/
    images/
    js/
      app.js
      pages/
        home-page.js, login-page.js, register-page.js, profile-page.js,
        teams-page.js, players-page.js, matches-page.js, standings-page.js,
        venues-page.js, users-page.js
  views/
    home, login, register, profile, teams, players, matches,
    standings, venues, users, 404 (.html)
  services/
  utils/
    config.js, auth.js, rest-client.js, utils.js
backend/
  index.php
  .htaccess
  composer.json
  composer.lock
  config/
    config.example.php
  utils/
    exceptions.php
    Validator.php
    Logger.php
    Roles.php
  public/
    v1/
      docs/
        index.html
        swagger.php
        doc_setup.php
        paths/
  rest/
    routes/
      AuthRoutes.php, RoleRoutes.php, UserRoutes.php, TeamRoutes.php,
      PlayerRoutes.php, VenueRoutes.php, MatchRoutes.php, StandingRoutes.php
    services/
      BaseService.php, AuthService.php, RoleService.php, UserService.php,
      TeamService.php, PlayerService.php, VenueService.php, MatchService.php,
      StandingService.php, WeatherService.php, test.php
    dao/
      BaseDao.php
      RoleDao.php
      UserDao.php
      TeamDao.php
      PlayerDao.php
      VenueDao.php
      MatchDao.php
      StandingDao.php
      test.php
    middleware/
      AuthMiddleware.php, RoleMiddleware.php,
      RequestLogMiddleware.php, ErrorMiddleware.php
  logs/
database/
  rukometni_centar.sql
README.md
AGENTS.md
docs/
  AI_LOG.md
  ERD.md
.gitignore
```

## Milestone 1 checklist

This milestone includes:

- setup and project structure
- static frontend pages
- simplified SPA navigation
- ERD/database model
- project README and AI documentation files

## Milestone 2 checklist

- MySQL schema and bcrypt-hashed sample accounts in `database/rukometni_centar.sql`
- Shared PDO connection and prepared-statement CRUD DAOs for all seven tables
- DAO smoke test in `backend/rest/dao/test.php`

## Milestone 3 checklist

- One service per entity with validation and business rules, built on `BaseService`, `Validator` and HTTP exceptions
- FlightPHP routes for all CRUD operations of all entities, with one global JSON error handler
- OpenAPI documentation with Swagger UI in `backend/public/v1/docs/`
- External API: match weather from Open-Meteo with timeouts, error logging and a 503 fallback
- Service tests in `backend/rest/services/test.php`

## Milestone 4 checklist

- JWT login and registration (`/auth/*`) with firebase/php-jwt; the secret and lifetime are in the local config
- Middleware: token check (401), role check (403), request logging and error logging
- Three roles with different permissions (admin, manager, user), enforced on every route and documented in Swagger (bearer token, 401/403 answers)
- Frontend fully connected to the API with AJAX: every view loads its data from the API, with add/edit/delete forms for the roles that may use them, a profile page and an admin page for users and roles
- The Open-Meteo weather of a match shown on the Matches page, with an error message when the API fails
- Info and error logs in `backend/logs/`

## Deployment and API docs

- Swagger/OpenAPI (local): `http://localhost/Web-Programming-vol-3/backend/public/v1/docs/`
- Deployed app: to be added when public hosting is completed

## AI usage documentation

This project follows the course requirement that AI usage is documented. See:

- [AGENTS.md](AGENTS.md)
- [docs/AI_LOG.md](docs/AI_LOG.md)

## Notes

- Backend credentials and secret values must be kept out of GitHub.
- All logic must be separated cleanly between backend and frontend.
- The frontend is connected to the REST API. Hiding a button in the frontend is only for convenience; every permission is checked again by the backend.

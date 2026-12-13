# STAGE API

A NestJS backend API that synchronizes and serves transit reference data (agents, agencies, departures, lines, functions) from an external Oracle REST (ORDS) API into a local PostgreSQL database.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | NestJS 11 |
| Language | TypeScript 5.7 |
| ORM | TypeORM 1.1 |
| Database | PostgreSQL (via `pg`) |
| Authentication | JWT (access + refresh tokens), Passport.js, bcrypt |
| HTTP Client | Axios (`@nestjs/axios`) |
| Validation | class-validator, class-transformer |
| Testing | Jest 30, Supertest |

## Prerequisites

- Node.js (v18+)
- PostgreSQL running and accessible
- Network access to the ORDS API at `http://197.3.5.106:9280`

## Setup and Installation

```bash
npm install
cp .env.example .env
# Edit .env with your database credentials, JWT secrets, and API URL
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `0000` | PostgreSQL password |
| `DB_NAME` | `dbTest` | PostgreSQL database name |
| `AGENT_API_URL` | `http://197.3.5.106:9280/ords/ti/stage/dragents` | External API URL for agent data |
| `JWT_ACCESS_SECRET` | — | Secret key for access token signing |
| `JWT_REFRESH_SECRET` | — | Secret key for refresh token signing |
| `JWT_ACCESS_EXPIRES` | `15m` | Access token expiration |
| `JWT_REFRESH_EXPIRES` | `7d` | Refresh token expiration |
| `PORT` | `3000` | Application listen port |

## Running the App

```bash
# Development (watch mode)
npm run start:dev

# Debug mode (with inspector)
npm run start:debug

# Production
npm run build
npm run start:prod
```

## Linting

```bash
npm run lint
```

## Architecture

The application is organized into feature modules under `src/`. Each module follows the NestJS convention: controller, service, entity, DTOs, and module definition.

```
src/
├── main.ts                    # Bootstrap, CORS, ValidationPipe
├── app.module.ts              # Root module (imports all feature modules)
├── agency/                    # Agency reference data
├── agents/                    # Agent (employee) data with enrichment
├── depart/                    # Departure records
├── deprotat/                  # Departure-by-rotation records
├── dr-fonct/                  # Function/role lookup table
├── dr-fonc-ag/                # Agent-to-function assignments
├── situ-agents/               # Agent situation/assignment snapshots
├── line/                      # Transit line/route definitions
├── users/                     # User management (registration, profiles)
└── auth/                      # JWT authentication (login, refresh, logout)
```

### Module Relationships

- **AgentsModule** imports `SituAgentsModule`, `DrFoncAgModule`, `DrFonctModule` to enrich agent data with center, agency, and function information.
- **DeprotatModule** imports `AgentsModule` and `LineModule` to resolve driver names and line display names.
- **AuthModule** imports `UsersModule` for credential validation and token storage.
- All other modules are standalone and fetch directly from the external ORDS API.

### External API Integration

All modules consume data from an Oracle REST Data Services (ORDS) API. Each module has a `/sync` endpoint that fetches the latest data from ORDS and upserts it into the local PostgreSQL database.

| Module | ORDS Endpoint | Paginated |
|--------|--------------|-----------|
| Agency | `/ords/ti/exploitation/agency` | No |
| Agents | `/ords/ti/stage/dragents` | Yes (1000/page) |
| Depart | `/ords/ti/exploitation/depart` | No |
| Deprotat | `/ords/ti/exploitation/deprotat` | No |
| Dr-Fonct | `/ords/ti/stage/drfonct` | No |
| Dr-Fonc-Ag | `/ords/ti/stage/drfoncag` | No |
| Situ-Agents | `/ords/ti/stage/situ_agents` | No |
| Line | `/ords/ti/stage/ligne` | No |

All ORDS endpoints return `{ items: [...], hasMore: boolean }`. HTTP timeout is set to 60 seconds. Errors are re-thrown as `HttpException` with status 502.

## Database Schema

TypeORM is configured with `synchronize: true`, meaning tables are automatically created/updated from entity definitions on application boot.

| Entity | Table | Primary Key(s) | Description |
|--------|-------|----------------|-------------|
| `Agency` | `agency` | `id` (string) | Transit agencies |
| `Agent` | `agent` | `matric` (int) | Employee records (50+ fields) |
| `Depart` | `depart` | `id` (string) | Departure records |
| `Deprotat` | `deprotat` | `id` (string) | Rotation-based departures |
| `Drfonct` | `drfonct` | `cdfonc` (varchar) | Function/role definitions |
| `DrFoncAg` | `DrFoncAg` | `matric` + `cdfonc` + `dat_eff` | Agent-function assignments |
| `SituAgents` | `SituAgent` | `matric` + `journee` | Agent situation snapshots |
| `Line` | `line` | `deccent` + `decagenc` + `denumli` | Transit lines/routes |
| `User` | `users` | `id` (UUID, auto-generated) | Application users |

> **Note:** There are no TypeORM `@ManyToOne`/`@OneToMany` relation decorators. All entity relationships are resolved in application code via service-level lookups, not foreign keys in the database.

## API Endpoints

### Health Check

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/` | No | Returns "Hello World!" |

### Agency

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/agency` | No | Get all agencies |
| `POST` | `/agency/sync` | No | Sync agencies from ORDS API |

**GET /agency response:**

```json
[
  {
    "id": "123",
    "decagenc": 1,
    "delagenc": "Agency Name",
    "deccent": 10,
    "dateSync": "2025-01-01T00:00:00.000Z"
  }
]
```

### Agents

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `POST` | `/agents` | No | Create a new agent |
| `GET` | `/agents` | No | Get all agents (enriched with center, agency, function) |
| `GET` | `/agents/fields` | No | Get selected fields with optional filters |
| `POST` | `/agents/sync` | No | Sync agents from ORDS API |
| `GET` | `/agents/:id` | No | Get one agent by matriculation number |
| `PATCH` | `/agents/:id` | No | Update an agent |
| `DELETE` | `/agents/:id` | No | Delete an agent |

**POST /agents request body:**

```json
{
  "matric": 12345,
  "cdnivau": "A",
  "nom": "Doe",
  "prenom": "John",
  "numtel": "0600000000",
  "numtel2": "0600000001"
}
```

**GET /agents/fields query parameters:**

- `fields` -- comma-separated list of allowed fields: `matric`, `nom`, `prenom`, `cdnivau`, `numtel`, `numtel2`
- `deccent` -- filter by center code
- `decagenc` -- filter by agency code

### Depart

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/depart` | No | Get all departures |
| `GET` | `/depart/fields` | No | Get selected fields |
| `POST` | `/depart/sync` | No | Sync departures from ORDS API |

**GET /depart/fields query parameters:**

- `fields` -- comma-separated list of field names to select

### Deprotat (Rotation Departures)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/deprotat` | No | Get all rotation departures |
| `GET` | `/deprotat/fields` | No | Get selected fields (enriched with agent names + line name) |
| `GET` | `/deprotat/denumli/:denumli` | No | Get rotation departures by line code(s) |
| `POST` | `/deprotat/sync` | No | Sync rotation departures from ORDS API |

**GET /deprotat/denumli/:denumli path parameters:**

- `:denumli` -- line code(s), e.g. `U6` or `U6,U19A`

### Dr-Fonct (Function Definitions)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/dr-fonct` | No | Get all function definitions |
| `GET` | `/dr-fonct/fields` | No | Get selected fields |
| `POST` | `/dr-fonct/sync` | No | Sync function definitions from ORDS API |

**GET /dr-fonct response:**

```json
[
  {
    "cdfonc": "CD1",
    "lbfonc": "Conducteur",
    "facteur": "F1",
    "lbfonc2": "Driver"
  }
]
```

### Dr-Fonc-Ag (Agent-Function Assignments)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/dr-fonc-ag` | No | Get all agent-function assignments |
| `GET` | `/dr-fonc-ag/fields` | No | Get selected fields |
| `POST` | `/dr-fonc-ag/sync` | No | Sync assignments from ORDS API |

### Situ-Agents (Agent Situations)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/situ-agents` | No | Get all agent situation records |
| `GET` | `/situ-agents/fields` | No | Get selected fields |
| `POST` | `/situ-agents/sync` | No | Sync situations from ORDS API |

### Line (Transit Lines)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/line` | No | Get all lines |
| `GET` | `/line/fields` | No | Get selected fields |
| `GET` | `/line/denumli/:denumli` | No | Get line name(s) by line code(s) |
| `POST` | `/line/sync` | No | Sync lines from ORDS API |

### Users

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `POST` | `/users` | No | Register a new user |
| `GET` | `/users/me` | JWT Access | Get current user profile |
| `PATCH` | `/users/me` | JWT Access | Update own center/agency assignment |
| `POST` | `/users/me/change-password` | JWT Access | Change own password |

**POST /users request body:**

```json
{
  "username": "johndoe",
  "password": "securePassword123",
  "deccent": 10,
  "decagenc": 1
}
```

### Authentication

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `POST` | `/auth/login` | No | Login and receive access + refresh tokens |
| `POST` | `/auth/refresh` | JWT Refresh | Rotate tokens (returns new access + refresh) |
| `POST` | `/auth/logout` | JWT Access | Invalidate refresh token |

**POST /auth/login request body:**

```json
{
  "username": "johndoe",
  "password": "securePassword123"
}
```

**POST /auth/login response:**

```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ..."
}
```

## Authentication System

The application uses a dual-token JWT authentication strategy:

1. **Access Token** -- Short-lived (15 minutes default). Used for API requests. Payload: `{ sub: userId, username }`.
2. **Refresh Token** -- Long-lived (7 days default). Used to obtain new access tokens. Stored as a bcrypt hash in the `users` table.

### Auth Flow

```
Login (/auth/login)
  -> Validate credentials (bcrypt compare)
  -> Generate access + refresh JWTs
  -> Hash refresh token with bcrypt, store in DB
  -> Return both tokens to client

API Request
  -> Client sends access token in Authorization header: "Bearer <token>"
  -> JwtStrategy validates token, attaches user to request

Token Refresh (/auth/refresh)
  -> Client sends refresh token
  -> JwtRefreshStrategy validates token
  -> Compare against stored hash in DB
  -> Rotate both tokens (generate new pair, update DB hash)

Logout (/auth/logout)
  -> Clear stored refresh token hash in DB
  -> Client discards tokens
```

### Guards

- `JwtAuthGuard` -- Protects routes requiring an access token.
- `JwtRefreshGuard` -- Protects the refresh endpoint.

Apply guards to individual routes using `@UseGuards(JwtAuthGuard)` or globally in the module.

### CORS Configuration

CORS is enabled for the following origins (configured in `src/main.ts`):

- `http://localhost:3001`
- `http://localhost:5173`

Credentials are allowed (`credentials: true`).

### Global ValidationPipe

A global `ValidationPipe` is configured with:

- `whitelist: true` -- strips unknown properties from requests
- `forbidNonWhitelisted: true` -- throws 400 for unknown properties
- `transform: true` -- auto-transforms payloads to DTO instances

## Data Enrichment Pipeline

The Agents module enriches raw agent data with contextual information from related modules. This enrichment runs on `GET /agents` and `GET /agents/fields`.

### Enrichment Steps

1. **Fetch agents** from the local `agent` table.
2. **Resolve center/agency** via `SituAgentsService.getCenterAgencyByMatric()` -- queries the external ORDS API for each agent's latest situation record to find their assigned `deccent` and `decagenc`.
3. **Resolve function code** via `DrFoncAgService.getCdfoncByMatric()` -- queries the ORDS API for each agent's latest function assignment to get their `cdfonc`.
4. **Resolve function label** via `DrFonctService.getLbfoncByCdfonc()` -- queries the ORDS API to map each `cdfonc` to a human-readable `lbfonc` (e.g. "Conducteur").

The Deprotat module similarly enriches rotation departures:

1. **Resolve driver names** via `AgentService` -- maps `matric`/`matric1` to `nom`/`prenom`.
2. **Resolve line names** via `LineService` -- maps `denumli` to `denomli` (display name).

## Testing

### Unit Tests

```bash
npm test
```

Tests are located alongside their source files as `*.spec.ts`. There are 20 spec files covering all modules:

| Module | Spec Files |
|--------|-----------|
| App | `app.controller.spec.ts` |
| Agents | `agents.service.spec.ts`, `agents.controller.spec.ts` |
| Agency | `agency.service.spec.ts`, `agency.controller.spec.ts` |
| Depart | `depart.service.spec.ts`, `depart.controller.spec.ts` |
| Deprotat | `deprotat.service.spec.ts`, `deprotat.controller.spec.ts` |
| Dr-Fonct | `dr-fonct.service.spec.ts`, `dr-fonct.controller.spec.ts` |
| Dr-Fonc-Ag | `dr-fonc-ag.service.spec.ts`, `dr-fonc-ag.controller.spec.ts` |
| Situ-Agents | `situ-agents.service.spec.ts`, `situ-agents.controller.spec.ts` |
| Line | `line.service.spec.ts`, `line.controller.spec.ts` |
| Users | `users.service.spec.ts` |
| Auth | `auth.service.spec.ts`, `auth.controller.spec.ts` |

### E2E Tests

```bash
npm run test:e2e
```

Requires a running PostgreSQL instance since it boots the full `AppModule`. Located in `test/app.e2e-spec.ts`.

### Test Coverage

```bash
npm run test:cov
```

## Known Issues and Limitations

1. **`synchronize: true` in production** -- TypeORM auto-creates/updates tables on every boot. This is convenient for development but dangerous in production, as it can cause data loss. Consider using migrations for production deployments.

2. **Enrichment services fetch from API instead of local DB** -- `DrFonctService.getLbfoncByCdfonc()`, `DrFoncAgService.getCdfoncByMatric()`, and `SituAgentsService.getCenterAgencyByMatric()` all fetch data from the external ORDS API rather than querying the local database. This means every `GET /agents` request triggers 3 external API calls, increasing latency and creating a dependency on the external API being available.

3. **No TypeORM relations** -- Entity relationships are resolved in application code, not via database foreign keys. This means there are no referential integrity constraints at the database level.

4. **French-language error messages** -- Some log messages and error responses are in French (e.g. ORDS sync failure messages).

5. **`DB_USERNAME` vs `DB_USER`** -- The `.env.example` comments reference `DB_USERNAME` but the actual configuration in `app.module.ts` reads `DB_USER`.

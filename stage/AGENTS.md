# AGENTS.md

NestJS 11 + TypeORM (PostgreSQL) API that syncs reference data (agency, depart, deprotat, agents) from an external Oracle REST (ORDS) API at `http://197.3.5.106:9280/ords/ti/exploitation/...` via `@nestjs/axios`.

## Commands

- `npm run start:dev` — watch mode. Needs a running Postgres; boots the app and connects on startup.
- `npm run build` — `nest build` (type-checks).
- `npm run lint` — eslint **with `--fix`**, so it mutates files.
- `npm test` — jest (`rootDir: src`, matches `*.spec.ts`).
- `npm run test:e2e` — jest via `test/jest-e2e.json`; imports `AppModule`, so it requires a reachable Postgres.
- `npm run test:cov` — jest with coverage.

Run `npm run build` and `npm test` before claiming a change is verified — this repo does not compile or test green today.

## Current broken state (verified)

- `src/agents/agents.service.ts:6` imports `./entites/agents.entity` — typo (`entites`) **and** the real file is `entities/agent.entity.ts` (exports `Agent`, `@Entity('agency')`). Build fails here.
- `src/agents/agents.controller.ts` calls `AgentService.create/findAll/findOne/update/remove`, which don't exist on the service (it only has `fetchFromApi`/`getAll`/`syncFromApi`).
- All `*.spec.ts` except `app.controller.spec.ts` fail: they compile modules with only `providers: [Service]` and never mock injected deps (`HttpService`, TypeORM `Repository`, `UsersService`, `ConfigService`). `users.service.spec.ts` is empty.
- `AuthModule` exists but is **not imported in `AppModule`** — auth routes are not served.

## Config & env gotchas

- `@nestjs/config`'s `ConfigModule.forRoot()` is never called and there is no dotenv import; `src/app.module.ts` reads `process.env.*` directly. A `.env` file is **not auto-loaded** — set vars in the process environment.
- `.env.example` names `DB_USERNAME`, but `app.module.ts` reads `DB_USER` (default `postgres`). Reconcile when touching this.
- `AuthService` injects `ConfigService`, but since `ConfigModule` isn't imported anywhere, `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` from `.env.example` won't resolve at runtime.
- TypeORM is configured with `synchronize: true` — tables are created/updated from entities on boot. No migration tooling is set up.
- `src/main.ts` hardcodes CORS to `http://localhost:5173` and enables a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- Some log/error messages are in French (e.g. ORDS sync failures).

## Architecture

- Feature modules under `src/<feature>/` with controller, service, module, `dto/`, `entities/`. `AppModule` imports `Deprotat`, `Agency`, `Depart`, `Agents`.
- `UsersModule` provides `UsersService` (exports it); `AuthModule` builds on it with JWT + passport and bcrypt-hashed refresh tokens.
- A local `nestjs-best-practices` skill is installed at `.agents/skills/nestjs-best-practices` (source `kadajett/agent-nestjs-skills`) and is loaded for this repo.


## PLANNING MODE
- Always ask clarifying questions
- Never assume design, tech stack or features
- Use deep-dive sub-agents to assist with research
- Use deep-dive sub-agents to review the diïferent aspects of your plan before
presenting to thet user

## CHANGE / EDIT
- Never implement features yourself when possible - use sub-agents!
-identify changes from the plan that can be implemented in parallel, and use
sub-agents to implement the features efficiently
- When using sub-agents to implement features, act as a coordinator only
- Use the best model for the task - premium models for complex tasks (like
coding) and mid-tier models for simpler tasks, like documentation
- After completing features (large or small), always run comands like lint,
type check and next build to check code quality


## TESTING
- Use any testing tools, libraries available to the project for testing your
changes
- Never assume your changes simply work, always test!
- If the project does not have any testing tools, scripts, MCP tools, skills,
etc. available for testing, ask the user whether testing should be skipped.
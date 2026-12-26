# FoodHub Database Guide

FoodHub uses **PostgreSQL 19** as its database and **Flyway** (inside `foodhub/`) as the single source of truth for schema migrations (`foodhub/src/main/resources/db/migration/`). Hibernate runs with `ddl-auto: validate` so the application verifies schema compatibility instead of mutating tables at runtime.

---

## Recommended Setup: Docker Compose

On any machine with Docker installed, start PostgreSQL from the repository root:

```powershell
Copy-Item .env.example .env
# Set DB_PASSWORD in .env
docker compose up -d
```

To stop without deleting data:
```powershell
docker compose stop
```

To reset completely (deletes local dev database volume):
```powershell
docker compose down -v
```

---

## Local PostgreSQL 19 Setup (Without Docker)

You can use **any** PostgreSQL 19 instance listening on `localhost:5432` with an empty or existing `foodhub` database (for example, the standard Windows `postgresql-x64-19` service).

- When Spring Boot starts, **Flyway** applies `V1__init_schema.sql` automatically on a fresh database (or baselines existing Hibernate tables at `V1`).
- When `FLYWAY_LOCATIONS=classpath:db/migration,classpath:db/dev-seed` is set in `.env` (or `--spring.profiles.active=dev`), Flyway also runs `R__dev_seed.sql` idempotently to populate all **8 restaurants** and **64 menu items** (48 available, 16 unavailable with out-of-stock ingredients).
- When `DEV_SEED_ENABLED=true` is set in `.env` (local dev only — defaults to `false` in production), `DevOwnerSeeder` also creates two local-dev owner accounts using `DEV_OWNER_PASSWORD` (default `OwnerDev123!`):
  - `owner.napoli@foodhub.local` → owns **Napoli Brick Oven**
  - `owner.cedar@foodhub.local` → owns **Cedar & Smoke**
- **Production safety:** `FLYWAY_LOCATIONS` defaults to `classpath:db/migration` only and `DEV_SEED_ENABLED` defaults to `false`, so neither sample restaurants nor dev owner accounts are ever seeded in production.

### Helper Scripts (`database\start.ps1` & `database\stop.ps1`)
Run `.\database\start.ps1` to verify (or start) your active PostgreSQL 19 instance on `localhost:5432` (uses the Windows `postgresql-x64-19` service by default when installed, so it won't collide with port `5432`):

```powershell
.\database\start.ps1
.\database\stop.ps1
```

If you explicitly want to use the isolated project-local cluster in `database\data` instead of the Windows service, stop `postgresql-x64-19` first and pass `-UseLocalCluster`:

```powershell
.\database\start.ps1 -UseLocalCluster
.\database\stop.ps1 -UseLocalCluster
```

### Manual SQL Seeding
`database/seed.sql` contains the same complete, idempotent 8-restaurant / 64-meal dataset for manual execution via `psql` if needed:

```powershell
& 'C:\Program Files\PostgreSQL\19\bin\psql.exe' -h localhost -p 5432 -U postgres -d foodhub -f .\database\seed.sql
```

### pgAdmin Connection Settings
- **Host:** `localhost`
- **Port:** `5432` (or `DB_PORT` from `.env`)
- **Maintenance database:** `postgres`
- **Username:** `postgres` (or `DB_USERNAME` from `.env`)
- **Password:** your `DB_PASSWORD` from `.env`

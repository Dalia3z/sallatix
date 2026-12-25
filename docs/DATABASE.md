# Database (local development)

Sallatix uses **PostgreSQL** via Prisma ORM 6. This document covers the local
development database.

## Option A — Docker (preferred when available)

```bash
docker compose up -d
```

Starts `postgres:16` with user/password/database `sallatix` on port `5432`.

## Option B — Portable PostgreSQL binaries (no Docker, no admin)

This environment had no Docker or system PostgreSQL, so a portable build was
used. Steps (run from a directory outside the repo, e.g. `~/.sallatix-pg`):

```powershell
# 1. Download + extract (binaries only, no installer)
curl.exe -L -o pg.zip "https://get.enterprisedb.com/postgresql/postgresql-16.11-1-windows-x64-binaries.zip"
tar -xf pg.zip

# 2. Initialize a data directory (superuser "sallatix", UTF8, local trust auth)
.\pgsql\bin\initdb.exe -D .\data -U sallatix -E UTF8 --auth=trust

# 3. Start
.\pgsql\bin\pg_ctl.exe -D .\data -l postgres.log start

# 4. Create databases
.\pgsql\bin\createdb.exe -h localhost -p 5432 -U sallatix sallatix
.\pgsql\bin\createdb.exe -h localhost -p 5432 -U sallatix sallatix_test

# Stop
.\pgsql\bin\pg_ctl.exe -D .\data stop
```

> **Trust auth** is used only for this local, loopback-bound development
> database. Production uses managed credentials (see `.env.example`); do not
> use trust auth in production.

## Applying schema

```bash
npm run db:migrate   # prisma migrate dev (creates + applies migrations)
npm run db:seed      # demo data (clearly marked)
```

## Test database isolation

Integration tests run against a separate `sallatix_test` database so they can
never touch development data:

```bash
# apply migrations to the test DB, then run
npm run test:integration
```

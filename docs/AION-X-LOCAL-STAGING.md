# AION X — Isolated Local Staging

**Purpose:** Run the API and PostgreSQL in a disposable, isolated local environment for Testnet validation. This is not a public hosted staging deployment and is not production.

## Prerequisites

- Docker Engine and Docker Compose plugin.
- Node.js is not required on the host.
- A local browser demo may run separately from `apps/demo`.

## Start

From the repository root:

```bash
cp .env.staging.example .env.staging
```

Replace both placeholders with newly generated staging-only secrets. For example:

```bash
openssl rand -hex 32
openssl rand -base64 32
```

Use the first output for `POSTGRES_PASSWORD` and the second for `MFA_ENCRYPTION_KEY`. Keep `.env.staging` out of Git and do not reuse credentials from any other environment.

Build, migrate and start the isolated API/database:

```bash
docker compose --env-file .env.staging -f compose.staging.yaml up --build -d
docker compose --env-file .env.staging -f compose.staging.yaml ps
docker compose --env-file .env.staging -f compose.staging.yaml logs --tail=100 api
```

The API is bound to loopback only at `http://127.0.0.1:3300`; PostgreSQL is not published to the host. The database volume is named `aion_x_staging_pg`. The compose command runs Prisma migrations against this dedicated staging database before starting the API.

## Smoke tests

```bash
curl --fail http://127.0.0.1:3300/v1/health
```

Expected response:

```json
{"status":"ok","service":"aion-x-api"}
```

Then run the API's automated suites from a separate checkout or local Node.js environment against a disposable test database, following the test commands in the API README. Do not run destructive integration tests against a persistent staging or production database.

For browser testing, run the demo separately and set its API base URL to `http://127.0.0.1:3300` using the frontend's documented environment variable. The exact CORS origin and `WALLET_LINK_DOMAIN` must match the actual local frontend origin/hostname.

## Verify isolation

- Compose creates a dedicated PostgreSQL container and named volume.
- The database port is not exposed to the host.
- API port is bound to `127.0.0.1`, not a public interface.
- No production database URL, credentials, wallet keys or customer data are used.
- Stellar operations must remain on Testnet and be approved in a human-controlled wallet.

## Stop and reset

Stop without deleting test data:

```bash
docker compose --env-file .env.staging -f compose.staging.yaml down
```

Delete the disposable database volume only when its data is no longer needed:

```bash
docker compose --env-file .env.staging -f compose.staging.yaml down -v
```

The reset command permanently deletes the local staging database. Confirm that no evidence needed for review remains before using it.

## Limits

This creates a reproducible local staging stack; it does not provision public cloud hosting, a public staging domain, remote monitoring or backups. It does not complete real iPhone/desktop wallet testing or an independent security review. Production remains out of scope.

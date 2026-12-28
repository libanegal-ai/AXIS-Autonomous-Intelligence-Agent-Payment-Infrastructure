# AION X API — Local Quickstart

**Scope:** local development only. This guide starts the existing NestJS API foundation; it does not create a live Stellar payment demo or imply production readiness.

## Prerequisites

- Node.js 20 or newer
- npm
- A local PostgreSQL database that you control
- OpenSSL (for generating the local MFA encryption key)

The API package is located in `apps/api`. There is no repository-root `package.json`; run the commands below from the API directory.

## 1. Install dependencies

```bash
cd apps/api
npm install
```

This repository currently does not provide a committed npm lockfile for this package. For repeatable CI or release builds, commit and use a reviewed lockfile before relying on dependency installation as a reproducible build.

## 2. Configure local environment

```bash
cp .env.example .env
```

Edit `.env` and set `DATABASE_URL` to a disposable local PostgreSQL database. Generate a 32-byte base64 key for local development:

```bash
openssl rand -base64 32
```

Set the result as `MFA_ENCRYPTION_KEY`. Do not commit `.env`, real credentials, or encryption keys.

Example shape (replace every placeholder):

```dotenv
DATABASE_URL="postgresql://LOCAL_USER:LOCAL_PASSWORD@localhost:5432/aion_x_dev?schema=public"
PORT=3000
NODE_ENV=development
MFA_ENCRYPTION_KEY="PASTE_LOCALLY_GENERATED_BASE64_KEY"
```

## 3. Generate Prisma client and prepare a disposable database

```bash
npm run prisma:generate
npx prisma db push --schema prisma/schema.prisma
```

**Important:** `prisma db push` is intended here only for a fresh, disposable local development database. Do not point this command at production, staging, shared, or any database containing data that must be preserved. This command synchronises the schema directly; it is not a reviewed production migration process.

## 4. Start the API

```bash
npm run start:dev
```

The API listens on port 3000 by default (or the configured `PORT`).

## 5. Verify the health endpoint

In a second terminal:

```bash
curl --fail http://localhost:3000/v1/health
```

Expected response:

```json
{"status":"ok","service":"aion-x-api"}
```

A successful health response confirms that the HTTP process is responding. It is not evidence of a successful payment, wallet signing, database integration coverage, or production readiness.

## 6. Run available package checks

From `apps/api`:

```bash
npm run typecheck
npm run build
npm run test:identity
```

Record the actual command output and environment when reporting results. Do not describe a check as passing unless it has been run successfully.

## Current demo boundary

The repository separately documents two successful native-XLM payments on Stellar Testnet, each signed through a human-controlled wallet and independently verifiable through Stellar Horizon. Those transactions are evidence of Testnet payment activity; they are not an end-to-end AI-agent-initiated payment demonstration.

This quickstart does not claim that agent policy evaluation, approval orchestration, wallet signing, or payment execution is integrated end-to-end in the running API. Keep those capabilities marked as proposed or incomplete until demonstrated by code and reproducible tests.

## Safety and release boundary

- Use only a disposable local database for this quickstart.
- Never put private keys or signing secrets in model prompts, source control, or ordinary application logs.
- Do not use Testnet evidence to imply Mainnet settlement or production capability.
- Do not merge pending wallet/mobile changes or promote a production deployment until the required PostgreSQL integration tests, desktop/mobile wallet compatibility tests (including WalletConnect return-to-app), and independent security review are complete.

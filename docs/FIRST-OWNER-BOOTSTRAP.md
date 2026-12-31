# AION X — First Owner Bootstrap

The Render PostgreSQL database was provisioned and migrated, but initially contained no users or organizations. The API intentionally has no public self-registration route. Use this one-time bootstrap only to create the first organization OWNER.

## Security controls

- Endpoint: `POST /v1/bootstrap/owner`.
- Requires `X-AION-X-BOOTSTRAP-SECRET`.
- Server-side `AION_X_BOOTSTRAP_SECRET` must be at least 32 characters.
- Allowed only while both `User` and `Organization` tables are empty.
- Creates the first active user, organization, OWNER membership and append-only audit event in one serializable transaction.
- Password is stored using the existing scrypt password-hashing format.
- Request is rate-limited by source IP.
- After the first successful creation, any further bootstrap request is rejected even if the secret remains configured.

## One-time setup

1. Generate a random secret of at least 32 characters on your own device. Example on Windows PowerShell:

   ```powershell
   $secret = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
   $secret
   ```

2. In Render, add `AION_X_BOOTSTRAP_SECRET` either to the `aion-x-api` service Environment or to an Environment Group that is **linked to that API service**. If using the group, confirm the API service is attached to the group and redeploy the API after the variable is added. Do not paste the secret into GitHub, chat, or project documentation.
3. Open the Full Orbit demo’s **First-time Owner Setup** panel and enter the same secret, owner email, unique password, organization name and slug. The demo posts to the same endpoint and signs in after a successful bootstrap. The secret is cleared from the input on success.
4. Send one HTTPS request instead if you prefer a terminal:

   ```bash
   curl -X POST "https://aion-x-api-knbr.onrender.com/v1/bootstrap/owner" \
     -H "Content-Type: application/json" \
     -H "X-AION-X-BOOTSTRAP-SECRET: <YOUR_RANDOM_SECRET>" \
     -d '{
       "email": "owner@example.com",
       "password": "<A_UNIQUE_PASSWORD_OF_AT_LEAST_12_CHARACTERS>",
       "organizationName": "Axis Ledger Lab",
       "organizationSlug": "axis-ledger-lab"
     }'
   ```

5. Confirm the response returns `success: true`, an owner ID and organization ID.
6. Immediately remove `AION_X_BOOTSTRAP_SECRET` from the API service or linked Environment Group and redeploy. The empty-database check already makes the endpoint unusable after the first owner exists, but removing the secret reduces exposure.
7. Sign in through the Full Orbit demo using the owner email and password, then link the Stellar Testnet wallet with SEP-53.

## Important

- Do not use a shared, guessed or short secret.
- Use a unique password; do not reuse a personal email password.
- The bootstrap secret is separate from the owner password.
- This creates the first owner only. It does not create agents, policies, wallets, or payment records.
- If the database already contains any user or organization, bootstrap is permanently closed. Do not delete existing data to reopen it.

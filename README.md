# Kronberg Invest

Investor portal powered by Neon PostgreSQL and Better Auth. The account database, portfolio, trades, notifications, governance records, sessions, and verification codes are backed by Neon. Authentication email is delivered through Resend.

## Local setup

1. Use Node.js 20.19 or newer and install dependencies:

   ```sh
   npm install
   ```

2. Link this project to Neon and deploy the configured services:

   ```sh
   npm i -g neon@latest
   neon init -y --org-id org-snowy-glade-65030447 --project-id tiny-violet-21356990 --branch production --services postgres
   neon deploy
   ```

   The Neon CLI writes `DATABASE_URL` and `DATABASE_URL_UNPOOLED` into `.env`.

3. Set `BETTER_AUTH_SECRET` to a random secret of at least 32 characters, set `BETTER_AUTH_URL` to `https://invest.kronbergprivatefinance.org`, add your Resend API key, set `ADMIN_EMAIL` to the exact sign-in email for the account that should have administrator access, and set a strong server-only `ADMIN_PASSCODE`. `RESEND_FROM_EMAIL` is set to the verified Kronberg sender by default.

4. Apply app schema migrations to the production branch if needed:

   ```sh
   psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f neon/migrations/0001_app_schema.sql
   psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f neon/migrations/0002_sync_two_factor.sql
   psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f neon/migrations/0003_zero_initial_cash.sql
   ```

   Better Auth tables are managed with `npx auth migrate --config src/lib/auth-server.ts --yes`.

5. Start the app:

   ```sh
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Email verification uses a six-digit code sent to the address entered during registration.

## Production

Set the same server-only environment variables in the deployment host, including `ADMIN_EMAIL` set to the administrator's exact sign-in email and a strong `ADMIN_PASSCODE`. The passcode is required after administrator sign-in, and access expires after eight hours. Redeploy after changing environment values. Keep `BETTER_AUTH_URL` and `APP_URL` set to `https://invest.kronbergprivatefinance.org`, and route that domain to the Express app. Neon credentials, admin passcode, Better Auth secret, and Resend API key must never be exposed through `VITE_` variables.

## Migrating the Supabase source

The one-time importer in `scripts/migrate-supabase-to-neon.mjs` reads Supabase Auth and application tables with the server-only service key and upserts them into Neon. Existing passwords and TOTP seeds cannot be copied from the available source API; imported users need to set new passwords and enroll their authenticator again.

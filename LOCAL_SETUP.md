# Local setup

For the shortest path, follow [README.md](README.md). This file covers the configuration details.

## Requirements

- Node.js 20.19 or newer (Vite 8 requirement)
- A Supabase project

## Local configuration

1. Run `npm install`.
2. Run `npm run setup` and enter the Supabase Project URL and Publishable key. A legacy anon key also works. The optional server-only service role key is not needed for ordinary signup, login, and investor data access.
3. In the Supabase SQL Editor, run the complete `supabase/schema.sql` file once on a new project. It creates the app tables, row security policies, database functions, and starter asset records.
4. In **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and allow `http://localhost:3000/**` as a Redirect URL.
5. Run `npm run dev` and open `http://localhost:3000`.

Create your own first account before sharing the app. The first account created in a fresh database is assigned the admin role. Email confirmation can stay enabled; use the confirmation link sent by Supabase, or enter the code if the email template includes one.

## Vercel configuration

Add these Vercel environment variables for the environments you deploy, then redeploy:

- `VITE_SUPABASE_URL`: Supabase Project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase Publishable key or legacy anon key

Add the deployed Vercel domain under Supabase **Authentication → URL Configuration**. Keep service role or secret keys out of all `VITE_` variables. Some server-side admin operations require `SUPABASE_SERVICE_ROLE_KEY`; it is optional and must remain server-only.

## Preview without Supabase

The app can run in browser preview mode without a Supabase project, but preview accounts and data are stored only in that browser. They are not connected to a shared database.

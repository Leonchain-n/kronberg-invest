# Kronberg Invest

## Quick setup

You need a Supabase project and Node.js 20.19+.

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. In the project, open **Connect** and copy the **Project URL** and **Publishable key**. A legacy **anon** key also works.
3. In this project folder, run:

   ```sh
   npm install
   npm run setup
   ```

   Paste the URL and public key when prompted. Leave the optional server-only key blank for the initial setup.

4. In Supabase, open **SQL Editor → New query**. Open `supabase/schema.sql` from this project, copy all of it, paste it into the query, and click **Run**. Run this once for a new, empty Supabase project.
5. In Supabase, open **Authentication → URL Configuration**. Set **Site URL** to `http://localhost:3000` and add `http://localhost:3000/**` to **Redirect URLs**.
6. Start the app:

   ```sh
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000) and register your own account first. On a fresh database, its first registered account is assigned the admin role.

Supabase email confirmation can remain enabled. The signup screen accepts an email code if the template sends one, and also supports the confirmation link.

## Deploy on Vercel

In **Vercel → Project → Settings → Environment Variables**, add these for Production (and Preview if needed):

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase Publishable key (or legacy anon key) |

Then add your Vercel site URL to Supabase **Authentication → URL Configuration** as the Site URL and an allowed Redirect URL. Save the Vercel variables and redeploy. Do not put a Supabase secret or service-role key in any `VITE_` variable.

For more deployment and server configuration details, see [LOCAL_SETUP.md](LOCAL_SETUP.md).

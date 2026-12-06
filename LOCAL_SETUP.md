# Local Hosting Guide — Kronberg Capital Group

This application is configured to run permanently on your local machine or private server, grounded directly in your Supabase Postgres & Auth project.

## Prerequisites
- **Node.js** 18+ (`node -v`)
- A **Supabase** project (Cloud or local Supabase CLI)

## Step 1: Install Dependencies
```bash
npm install
```

## Step 2: Connect Your Supabase Project (1-Command Setup)
Run the interactive setup helper to create your `.env` file:
```bash
npm run setup
```
It will prompt you for:
1. **Supabase Project URL** (`https://your-project.supabase.co`)
2. **Supabase Public Anon Key**
3. **Supabase Service Role Key** *(optional, but unlocks Admin account creation, password resets, and user deletion directly from the Admin dashboard)*
4. **Backup Admin Email** *(optional)*

*(You can also copy `.env.example` to `.env` manually.)*

## Step 3: Initialize the Database Schema
1. Open your Supabase Dashboard → **SQL Editor**.
2. Copy the entire contents of `supabase/schema.sql`, paste into a new query, and click **Run**.
   - This provisions all tables (`profiles`, `assets`, `portfolio_holdings`, `transactions`, `managed_contracts`, `notifications`, `announcements`, `audit_logs`, `advisory_inquiries`), Row Level Security policies, atomic RPC functions, and seeds all 23 institutional assets.
3. Recommended for local testing: in Supabase Dashboard → **Authentication → Providers → Email**, disable **Confirm email** so newly registered local users can sign in immediately without email confirmation delays.

## Step 4: Start the Platform Locally
```bash
npm run dev
```
For a production build locally:
```bash
npm run build
npm run start
```
Open **http://localhost:3000** in your browser.

## First Admin Account & Investor Accounts
- **First Account = Automatic Executive Admin**: The very first user who registers on a fresh database is automatically assigned `role = 'admin'` in Supabase (`profiles.role`).
- **Additional Investors**: Register additional investor accounts (or create them from the Admin Dashboard if `SUPABASE_SERVICE_ROLE_KEY` is configured).
- **Deposit & Withdrawal Authorization Flow**:
  - Investor deposit and withdrawal requests are recorded with status `pending` and do **not** alter cash reserves until authorized.
  - Sign in as Admin and open the **Pending Deposit & Withdrawal Authorization Queue** (top of Admin Console or inside the **Transactions** tab / Investor Dossier) to click **Authorize & Grant** (updates `available_cash` atomically and marks `completed`) or **Decline**.
- **Full Admin Account Controls**:
  - Edit Cash Reserve digits, set Exact Total Portfolio Balance, credit ROI/profit distributions, edit/backdate/delete any Transaction History entry, adjust Holdings & ROI %, manage Index Fund Contract dates/rates, toggle KYC/2FA/Verification, reset investor passwords, or delete accounts.

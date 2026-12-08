BEGIN;
-- Neon application schema compatibility layer for the existing Supabase schema.
-- Auth sessions/users live in Better Auth tables; this compatibility table feeds legacy profile triggers.
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key,
  email text not null,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('kronberg.user_id', true), '')::uuid;
$$;

-- ============================================================================
-- Kronberg Capital Group — Complete Supabase PostgreSQL Schema, RLS & RPCs
-- Run this script once in your Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================================

do $$
begin
  create extension if not exists "pgcrypto";
exception when others then
  null;
end
$$;

-- 1. PROFILES TABLE (Linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Investor',
  email text not null unique,
  phone text not null default '',
  country text not null default 'United Kingdom',
  role text not null default 'user' check (role in ('user', 'admin')),
  is_verified boolean not null default false,
  kyc_status text not null default 'unsubmitted' check (kyc_status in ('unsubmitted', 'pending', 'verified', 'rejected')),
  kyc_document_type text,
  kyc_submitted_at timestamptz,
  two_factor_enabled boolean not null default false,
  avatar text,
  referral_code text,
  available_cash numeric(18, 2) not null default 25000.00 check (available_cash >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists full_name text not null default 'Investor';
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists country text not null default 'United Kingdom';
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.profiles add column if not exists is_verified boolean not null default false;
alter table public.profiles add column if not exists kyc_status text not null default 'unsubmitted';
alter table public.profiles add column if not exists kyc_document_type text;
alter table public.profiles add column if not exists kyc_submitted_at timestamptz;
alter table public.profiles add column if not exists two_factor_enabled boolean not null default false;
alter table public.profiles add column if not exists avatar text;
alter table public.profiles add column if not exists referral_code text;
alter table public.profiles add column if not exists available_cash numeric(18, 2) not null default 0.00;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- 2. ASSETS CATALOG TABLE
create table if not exists public.assets (
  id text primary key,
  symbol text not null unique,
  name text not null,
  category text not null check (category in ('stocks', 'real_estate', 'cannabis', 'crypto', 'forex', 'timber', 'commodities')),
  price numeric(18, 4) not null check (price > 0),
  change_24h numeric(18, 4) not null default 0,
  change_24h_percent numeric(10, 4) not null default 0,
  market_cap text,
  volume_24h text,
  description text not null,
  min_investment numeric(18, 2) not null default 1000.00,
  risk_level text not null default 'Moderate' check (risk_level in ('Conservative', 'Moderate', 'Aggressive')),
  historical_yield text,
  legal_jurisdiction text,
  is_live_api boolean not null default false,
  specifications jsonb not null default '{}'::jsonb,
  historical_data jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. PORTFOLIO HOLDINGS TABLE
create table if not exists public.portfolio_holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  asset_id text not null references public.assets(id) on delete restrict,
  asset_symbol text not null,
  asset_name text not null,
  category text not null,
  units numeric(18, 8) not null check (units >= 0),
  avg_buy_price numeric(18, 4) not null,
  current_price numeric(18, 4) not null,
  total_invested numeric(18, 2) not null,
  current_value numeric(18, 2) not null,
  unrealized_pnl numeric(18, 2) not null default 0,
  unrealized_pnl_percent numeric(10, 4) not null default 0,
  last_updated timestamptz not null default now(),
  unique (user_id, asset_id)
);

-- 4. FINANCIAL TRANSACTIONS LEDGER
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('deposit', 'withdrawal', 'investment_buy', 'investment_sell', 'dividend')),
  asset_symbol text,
  asset_name text not null,
  category text,
  amount numeric(18, 2) not null check (amount > 0),
  units numeric(18, 8),
  price_per_unit numeric(18, 4),
  status text not null default 'completed' check (status in ('completed', 'pending', 'rejected')),
  payment_method text not null,
  reference_code text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- 5. MANAGED INDEX FUND CONTRACTS
create table if not exists public.managed_contracts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  program_type text not null default 'index_fund',
  plan_title text not null,
  account_plan_type text not null check (account_plan_type in ('personal', 'joint', 'family', 'retirement')),
  tier_name text not null,
  currency text not null default 'EUR',
  principal_amount numeric(18, 2) not null check (principal_amount > 0),
  projected_final_payout numeric(18, 2) not null,
  projected_profit numeric(18, 2) not null,
  daily_rate_percent numeric(8, 4) not null,
  duration_days integer not null check (duration_days > 0),
  start_date timestamptz not null default now(),
  maturity_date timestamptz not null,
  status text not null default 'active' check (status in ('active', 'matured')),
  reference_code text not null
);

-- 6. NOTIFICATIONS TABLE
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'market' check (type in ('security', 'transaction', 'kyc', 'market', 'announcement')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. EXECUTIVE ANNOUNCEMENTS
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text not null default 'Market Intelligence',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  created_at timestamptz not null default now()
);

-- 8. WATCHLIST
create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  asset_id text not null references public.assets(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, asset_id)
);

-- 9. FORENSIC AUDIT LOGS (Append-Only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_email text not null,
  action text not null,
  ip_address text not null default 'Supabase RPC / API Gateway',
  details text not null,
  created_at timestamptz not null default now()
);

-- 10. PRIVATE WEALTH ADVISORY INQUIRIES
create table if not exists public.advisory_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'closed')),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- HELPER FUNCTION FOR ADMIN CHECK (Prevents RLS Recursion)
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ============================================================================
-- AUTH TRIGGER: AUTO-CREATE PROFILE ON SIGNUP & SYNC EMAIL VERIFICATION
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_phone text;
  v_country text;
  v_referral text;
  v_has_admin boolean;
  v_role text;
  v_kyc text;
  v_verified boolean;
  v_initial_cash numeric(18, 2);
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_phone := coalesce(trim(new.raw_user_meta_data->>'phone'), '');
  v_country := coalesce(nullif(trim(new.raw_user_meta_data->>'country'), ''), 'United Kingdom');
  v_referral := nullif(trim(new.raw_user_meta_data->>'referral_code'), '');

  -- Bootstrap: automatically grant admin clearance to the first account on a fresh database
  select exists (select 1 from public.profiles where role = 'admin') into v_has_admin;
  if not v_has_admin then
    v_role := 'admin';
    v_kyc := 'verified';
    v_verified := true;
    v_initial_cash := 25000.00;
  else
    v_role := 'user';
    v_kyc := 'unsubmitted';
    v_verified := (new.email_confirmed_at is not null);
    v_initial_cash := 0.00;
  end if;

  insert into public.profiles (
    id, full_name, email, phone, country, role, is_verified, kyc_status, two_factor_enabled, referral_code, available_cash
  ) values (
    new.id,
    v_full_name,
    lower(new.email),
    v_phone,
    v_country,
    v_role,
    v_verified,
    v_kyc,
    false,
    v_referral,
    v_initial_cash
  )
  on conflict (id) do update
    set email = excluded.email,
        is_verified = (new.email_confirmed_at is not null) or public.profiles.is_verified,
        updated_at = now();

  insert into public.notifications (user_id, title, message, type)
  values (
    new.id,
    case when v_role = 'admin' then 'Administrator Console Activated' else 'Welcome to Kronberg Capital Group' end,
    case when v_role = 'admin'
      then 'Your primary administrator credentials are active with full governance, balance, and settlement authority.'
      else 'Your segregated investor ledger has been provisioned. Submit a deposit request or complete KYC compliance from your dashboard.'
    end,
    'security'
  );

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (
    new.id,
    lower(new.email),
    case when v_role = 'admin' then 'ADMIN_BOOTSTRAP_REGISTRATION' else 'USER_REGISTRATION' end,
    format('%s onboarded from %s via Supabase Auth.', case when v_role = 'admin' then 'Primary Admin' else 'Investor' end, v_country)
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_verified()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles
    set is_verified = true, updated_at = now()
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_verified on auth.users;
create trigger on_auth_user_verified
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_verified();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.assets enable row level security;
alter table public.portfolio_holdings enable row level security;
alter table public.transactions enable row level security;
alter table public.managed_contracts enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.watchlist enable row level security;
alter table public.audit_logs enable row level security;
alter table public.advisory_inquiries enable row level security;

-- Profiles: Users read own profile; Admins read all; Users can only update non-financial profile metadata via RPC or restricted update
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

-- Block direct client mutations to sensitive profile fields (role, available_cash, kyc_status)
-- Profile updates happen safely via update_user_profile() RPC or server routes.

-- Assets: Public read; Admin write
drop policy if exists "assets_public_read" on public.assets;
create policy "assets_public_read" on public.assets
  for select using (true);

-- Portfolio Holdings: Users read own; Admins read all
drop policy if exists "holdings_select_own_or_admin" on public.portfolio_holdings;
create policy "holdings_select_own_or_admin" on public.portfolio_holdings
  for select using (auth.uid() = user_id or public.is_admin());

-- Transactions: Users read own; Admins read all
drop policy if exists "transactions_select_own_or_admin" on public.transactions;
create policy "transactions_select_own_or_admin" on public.transactions
  for select using (auth.uid() = user_id or public.is_admin());

-- Managed Contracts: Users read own; Admins read all
drop policy if exists "contracts_select_own_or_admin" on public.managed_contracts;
create policy "contracts_select_own_or_admin" on public.managed_contracts
  for select using (auth.uid() = user_id or public.is_admin());

-- Notifications: Users read and mark own as read
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select using (auth.uid() = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Announcements: Public read
drop policy if exists "announcements_public_read" on public.announcements;
create policy "announcements_public_read" on public.announcements
  for select using (true);

-- Watchlist: Users manage own watchlist
drop policy if exists "watchlist_all_own" on public.watchlist;
create policy "watchlist_all_own" on public.watchlist
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Audit Logs: Admins read all; Users can read own entries
drop policy if exists "audit_select_own_or_admin" on public.audit_logs;
create policy "audit_select_own_or_admin" on public.audit_logs
  for select using (auth.uid() = actor_user_id or public.is_admin());

-- Advisory Inquiries: Users insert/read own; Admins read all
drop policy if exists "advisory_select_own_or_admin" on public.advisory_inquiries;
create policy "advisory_select_own_or_admin" on public.advisory_inquiries
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "advisory_insert_own" on public.advisory_inquiries;
create policy "advisory_insert_own" on public.advisory_inquiries
  for insert with check (auth.uid() = user_id);

-- ============================================================================
-- ATOMIC SERVER-SIDE POSTGRESQL RPCs (SECURITY DEFINER + ROW LOCKING)
-- ============================================================================

-- 1. Safe Profile Update (only allows full_name, phone, country)
create or replace function public.update_user_profile(
  p_full_name text,
  p_phone text,
  p_country text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
  set full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
      phone = coalesce(trim(p_phone), phone),
      country = coalesce(nullif(trim(p_country), ''), country),
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (v_uid, v_profile.email, 'PROFILE_UPDATE', 'Investor profile details updated.');

  return v_profile;
end;
$$;

-- 2. Sync 2FA State
create or replace function public.set_two_factor_state(p_enabled boolean)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
  set two_factor_enabled = p_enabled,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (
    v_uid,
    v_profile.email,
    '2FA_STATE_CHANGE',
    format('Two-factor authentication %s', case when p_enabled then 'ENABLED' else 'DISABLED' end)
  );

  return v_profile;
end;
$$;

-- 3. Submit KYC
create or replace function public.submit_user_kyc(
  p_doc_type text,
  p_doc_number text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_masked text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if length(trim(coalesce(p_doc_number, ''))) < 3 then
    raise exception 'Valid document number is required';
  end if;

  update public.profiles
  set kyc_status = 'pending',
      kyc_document_type = trim(p_doc_type),
      kyc_submitted_at = now(),
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  v_masked := repeat('*', greatest(0, length(trim(p_doc_number)) - 4)) || right(trim(p_doc_number), 4);

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (v_uid, v_profile.email, 'KYC_SUBMISSION', format('Submitted %s (Ref: %s)', trim(p_doc_type), v_masked));

  return v_profile;
end;
$$;

-- 4. Atomic Deposit Request (Enters Pending Queue for Admin Authorization & Grant)
create or replace function public.execute_deposit(
  p_amount numeric,
  p_method text
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_tx public.transactions;
  v_ref text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Deposit amount must be positive';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Investor profile not found';
  end if;

  v_ref := 'DEP-' || right(extract(epoch from now())::bigint::text, 6) || '-VAULT';

  insert into public.transactions (
    user_id, type, asset_name, amount, status, payment_method, reference_code, notes
  ) values (
    v_uid,
    'deposit',
    format('Institutional Inbound Settlement (%s)', left(coalesce(nullif(trim(p_method), ''), 'Bank Wire'), 60)),
    round(p_amount, 2),
    'pending',
    coalesce(nullif(trim(p_method), ''), 'CHAPS / SWIFT Interbank Wire'),
    v_ref,
    'Deposit request queued for administrator authorization & grant.'
  )
  returning * into v_tx;

  insert into public.notifications (user_id, title, message, type)
  values (
    v_uid,
    'Deposit Request Submitted',
    format('Your deposit request of $%s (%s) is queued for administrator authorization.', round(p_amount, 2), v_ref),
    'transaction'
  );

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (v_uid, v_profile.email, 'TRANSACTION_DEPOSIT_REQUEST', format('Ref: %s | Amount: $%s | Status: PENDING', v_ref, round(p_amount, 2)));

  return v_tx;
end;
$$;

-- 5. Atomic Withdrawal Request (Checks Unencumbered Cash, Enters Pending Queue for Admin Authorization & Grant)
create or replace function public.execute_withdrawal(
  p_amount numeric,
  p_bank text
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_tx public.transactions;
  v_ref text;
  v_pending_out numeric;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Withdrawal amount must be positive';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Investor profile not found';
  end if;

  select coalesce(sum(amount), 0) into v_pending_out
  from public.transactions
  where user_id = v_uid and type = 'withdrawal' and status = 'pending';

  if (v_profile.available_cash - v_pending_out) < round(p_amount, 2) then
    raise exception 'Insufficient unencumbered cash balance (including pending withdrawals)';
  end if;

  v_ref := 'WTH-' || right(extract(epoch from now())::bigint::text, 6) || '-RED';

  insert into public.transactions (
    user_id, type, asset_name, amount, status, payment_method, reference_code, notes
  ) values (
    v_uid,
    'withdrawal',
    format('Capital Redemption (%s)', left(coalesce(nullif(trim(p_bank), ''), 'Validated Bank'), 40)),
    round(p_amount, 2),
    'pending',
    'Fedwire / CHAPS Outbound',
    v_ref,
    format('Outbound withdrawal to %s — awaiting administrator authorization & release.', left(coalesce(nullif(trim(p_bank), ''), 'Validated Bank'), 60))
  )
  returning * into v_tx;

  insert into public.notifications (user_id, title, message, type)
  values (
    v_uid,
    'Withdrawal Request Submitted',
    format('Your withdrawal request of $%s (%s) is awaiting administrator authorization.', round(p_amount, 2), v_ref),
    'transaction'
  );

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (v_uid, v_profile.email, 'TRANSACTION_WITHDRAWAL_REQUEST', format('Ref: %s | Amount: $%s | Status: PENDING', v_ref, round(p_amount, 2)));

  return v_tx;
end;
$$;

-- 6. Atomic Asset Trade Execution
create or replace function public.execute_asset_order(
  p_asset_id text,
  p_amount numeric
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_asset public.assets;
  v_holding public.portfolio_holdings;
  v_tx public.transactions;
  v_units numeric(18, 8);
  v_new_units numeric(18, 8);
  v_new_invested numeric(18, 2);
  v_new_avg numeric(18, 4);
  v_new_val numeric(18, 2);
  v_pnl numeric(18, 2);
  v_pnl_pct numeric(10, 4);
  v_ref text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_asset from public.assets where id = p_asset_id;
  if not found then
    raise exception 'Asset offering not found';
  end if;
  if p_amount is null or p_amount < v_asset.min_investment then
    raise exception 'Amount below minimum investment threshold ($%)', v_asset.min_investment;
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Investor profile not found';
  end if;
  if (
    v_profile.available_cash - coalesce(
      (select sum(amount) from public.transactions where user_id = v_uid and type = 'withdrawal' and status = 'pending'),
      0
    )
  ) < round(p_amount, 2) then
    raise exception 'Insufficient unencumbered liquid cash reserve';
  end if;

  v_units := round(p_amount / v_asset.price, 8);

  update public.profiles
  set available_cash = available_cash - round(p_amount, 2),
      updated_at = now()
  where id = v_uid;

  select * into v_holding from public.portfolio_holdings
  where user_id = v_uid and asset_id = p_asset_id
  for update;

  if found then
    v_new_units := v_holding.units + v_units;
    v_new_invested := v_holding.total_invested + round(p_amount, 2);
    v_new_avg := round(v_new_invested / v_new_units, 4);
    v_new_val := round(v_new_units * v_asset.price, 2);
    v_pnl := v_new_val - v_new_invested;
    v_pnl_pct := case when v_new_invested > 0 then round((v_pnl / v_new_invested) * 100, 4) else 0 end;

    update public.portfolio_holdings
    set units = v_new_units,
        avg_buy_price = v_new_avg,
        current_price = v_asset.price,
        total_invested = v_new_invested,
        current_value = v_new_val,
        unrealized_pnl = v_pnl,
        unrealized_pnl_percent = v_pnl_pct,
        last_updated = now()
    where id = v_holding.id;
  else
    insert into public.portfolio_holdings (
      user_id, asset_id, asset_symbol, asset_name, category,
      units, avg_buy_price, current_price, total_invested, current_value, unrealized_pnl, unrealized_pnl_percent
    ) values (
      v_uid, v_asset.id, v_asset.symbol, v_asset.name, v_asset.category,
      v_units, v_asset.price, v_asset.price, round(p_amount, 2), round(p_amount, 2), 0, 0
    );
  end if;

  v_ref := 'ORD-' || right(extract(epoch from now())::bigint::text, 6) || '-' || upper(left(regexp_replace(v_asset.symbol, '[^a-zA-Z0-9]', '', 'g'), 4));

  insert into public.transactions (
    user_id, type, asset_symbol, asset_name, category, amount, units, price_per_unit, status, payment_method, reference_code, notes
  ) values (
    v_uid, 'investment_buy', v_asset.symbol, v_asset.name, v_asset.category,
    round(p_amount, 2), v_units, v_asset.price, 'completed', 'Available Cash Reserve', v_ref,
    'Subscription executed under Reg D / Institutional mandate.'
  )
  returning * into v_tx;

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (v_uid, v_profile.email, 'TRANSACTION_INVESTMENT_BUY', format('Ref: %s | %s | $%s', v_ref, v_asset.symbol, round(p_amount, 2)));

  return v_tx;
end;
$$;

-- 7. Atomic Managed Index Fund Contract Subscription
create or replace function public.execute_managed_contract(
  p_account_type text,
  p_tier_name text,
  p_plan_title text,
  p_principal_eur numeric,
  p_usd_cost numeric,
  p_projected_payout numeric,
  p_projected_profit numeric,
  p_daily_rate numeric,
  p_duration_days integer
)
returns public.managed_contracts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_contract public.managed_contracts;
  v_ref text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_usd_cost is null or p_usd_cost <= 0 or p_principal_eur <= 0 then
    raise exception 'Invalid contract allocation parameters';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Investor profile not found';
  end if;
  if (
    v_profile.available_cash - coalesce(
      (select sum(amount) from public.transactions where user_id = v_uid and type = 'withdrawal' and status = 'pending'),
      0
    )
  ) < round(p_usd_cost, 2) then
    raise exception 'Insufficient unencumbered cash reserve ($% available; $% USD required)', v_profile.available_cash, round(p_usd_cost, 2);
  end if;

  update public.profiles
  set available_cash = available_cash - round(p_usd_cost, 2),
      updated_at = now()
  where id = v_uid;

  v_ref := 'IDX-' || right(extract(epoch from now())::bigint::text, 6) || '-' || upper(p_account_type);

  insert into public.managed_contracts (
    user_id, program_type, plan_title, account_plan_type, tier_name, currency,
    principal_amount, projected_final_payout, projected_profit, daily_rate_percent,
    duration_days, start_date, maturity_date, status, reference_code
  ) values (
    v_uid, 'index_fund', p_plan_title, p_account_type, p_tier_name, 'EUR',
    round(p_principal_eur, 2), round(p_projected_payout, 2), round(p_projected_profit, 2), p_daily_rate,
    p_duration_days, now(), now() + make_interval(days => p_duration_days), 'active', v_ref
  )
  returning * into v_contract;

  insert into public.transactions (
    user_id, type, asset_symbol, asset_name, category, amount, units, price_per_unit, status, payment_method, reference_code, notes
  ) values (
    v_uid, 'investment_buy', 'IDX-' || upper(p_account_type),
    format('Index Funds Collective Commodities — %s', p_plan_title),
    'commodities', round(p_usd_cost, 2), 1, round(p_usd_cost, 2), 'completed',
    'EUR/USD Managed Clearing (@ 1.08)', v_ref,
    format('€%s at %s%% daily for %s days.', p_principal_eur, p_daily_rate, p_duration_days)
  );

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (v_uid, v_profile.email, 'MANAGED_INDEX_ALLOCATION', format('Ref: %s | %s | €%s', v_ref, p_plan_title, p_principal_eur));

  return v_contract;
end;
$$;

-- 8. Admin RPCs (Also mirrored via Express server routes with Service Role)
create or replace function public.admin_update_kyc(p_target_user_id uuid, p_status text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;

  update public.profiles
  set kyc_status = p_status,
      updated_at = now()
  where id = p_target_user_id
  returning * into v_profile;

  insert into public.notifications (user_id, title, message, type)
  values (
    p_target_user_id,
    'KYC Compliance Decision',
    format('Your investor KYC verification status has been updated to: %s.', upper(p_status)),
    'kyc'
  );

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (auth.uid(), 'compliance@kronbergcapital.com', 'KYC_STATUS_DECISION', format('User %s KYC updated to %s', v_profile.email, upper(p_status)));

  return v_profile;
end;
$$;

create or replace function public.admin_revalue_asset(p_asset_id text, p_new_price numeric)
returns public.assets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asset public.assets;
  v_old_price numeric;
  v_change numeric;
  v_pct numeric;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  if p_new_price is null or p_new_price <= 0 then
    raise exception 'New price must be positive';
  end if;

  select * into v_asset from public.assets where id = p_asset_id for update;
  if not found then
    raise exception 'Asset not found';
  end if;

  v_old_price := v_asset.price;
  v_change := p_new_price - v_old_price;
  v_pct := case when v_old_price > 0 then (v_change / v_old_price) * 100 else 0 end;

  update public.assets
  set price = p_new_price,
      change_24h = v_change,
      change_24h_percent = v_pct,
      historical_data = historical_data || jsonb_build_array(jsonb_build_object('date', 'Updated', 'price', p_new_price)),
      updated_at = now()
  where id = p_asset_id
  returning * into v_asset;

  update public.portfolio_holdings
  set current_price = p_new_price,
      current_value = round(units * p_new_price, 2),
      unrealized_pnl = round(units * p_new_price, 2) - total_invested,
      unrealized_pnl_percent = case when total_invested > 0 then round(((round(units * p_new_price, 2) - total_invested) / total_invested) * 100, 4) else 0 end,
      last_updated = now()
  where asset_id = p_asset_id;

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (auth.uid(), 'admin@kronbergcapital.com', 'ASSET_PRICE_UPDATE', format('Asset %s revalued from $%s to $%s', v_asset.symbol, v_old_price, p_new_price));

  return v_asset;
end;
$$;

-- 9. Extended Admin Governance RPCs (All strictly guarded by public.is_admin())
create or replace function public.admin_update_profile(
  p_target_user_id uuid,
  p_full_name text default null,
  p_phone text default null,
  p_country text default null,
  p_role text default null,
  p_is_verified boolean default null,
  p_kyc_status text default null,
  p_kyc_document_type text default null,
  p_two_factor_enabled boolean default null,
  p_referral_code text default null,
  p_available_cash numeric default null,
  p_created_at timestamptz default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_actor_email text;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;

  if p_available_cash is not null and p_available_cash < 0 then
    raise exception 'Available cash must be non-negative';
  end if;

  select email into v_actor_email from public.profiles where id = auth.uid();

  update public.profiles
  set full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
      phone = coalesce(p_phone, phone),
      country = coalesce(nullif(trim(p_country), ''), country),
      role = case when p_role in ('user', 'admin') then p_role else role end,
      is_verified = coalesce(p_is_verified, is_verified),
      kyc_status = case when p_kyc_status in ('unsubmitted', 'pending', 'verified', 'rejected') then p_kyc_status else kyc_status end,
      kyc_document_type = case when p_kyc_document_type is not null then nullif(trim(p_kyc_document_type), '') else kyc_document_type end,
      two_factor_enabled = coalesce(p_two_factor_enabled, two_factor_enabled),
      referral_code = case when p_referral_code is not null then nullif(trim(p_referral_code), '') else referral_code end,
      available_cash = coalesce(round(p_available_cash, 2), available_cash),
      created_at = coalesce(p_created_at, created_at),
      updated_at = now()
  where id = p_target_user_id
  returning * into v_profile;

  if not found then
    raise exception 'Investor profile not found';
  end if;

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (
    auth.uid(),
    coalesce(v_actor_email, 'admin@kronbergcapital.com'),
    'ADMIN_USER_ACCOUNT_EDIT',
    format('Updated account parameters for %s (Balance: $%s)', v_profile.email, v_profile.available_cash)
  );

  return v_profile;
end;
$$;

create or replace function public.admin_create_transaction(
  p_target_user_id uuid,
  p_type text,
  p_asset_symbol text default null,
  p_asset_name text default 'Institutional Wire Settlement',
  p_category text default null,
  p_amount numeric default 0,
  p_units numeric default null,
  p_price_per_unit numeric default null,
  p_status text default 'completed',
  p_payment_method text default 'Institutional Admin Ledger',
  p_reference_code text default null,
  p_notes text default null,
  p_created_at timestamptz default null,
  p_apply_to_balance boolean default false
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.transactions;
  v_actor_email text;
  v_ref text;
  v_delta numeric;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Transaction amount must be positive';
  end if;

  select email into v_actor_email from public.profiles where id = auth.uid();
  v_ref := coalesce(nullif(trim(p_reference_code), ''), 'ADM-' || right(extract(epoch from now())::bigint::text, 6));

  insert into public.transactions (
    user_id, type, asset_symbol, asset_name, category, amount, units, price_per_unit,
    status, payment_method, reference_code, notes, created_at
  ) values (
    p_target_user_id, p_type, nullif(trim(p_asset_symbol), ''), p_asset_name, nullif(trim(p_category), ''),
    round(p_amount, 2), p_units, p_price_per_unit, p_status, p_payment_method, v_ref,
    nullif(trim(p_notes), ''), coalesce(p_created_at, now())
  )
  returning * into v_tx;

  if p_apply_to_balance and p_status = 'completed' then
    v_delta := case when p_type in ('deposit', 'dividend', 'investment_sell') then round(p_amount, 2) else -round(p_amount, 2) end;
    update public.profiles
    set available_cash = greatest(0, available_cash + v_delta),
        updated_at = now()
    where id = p_target_user_id;
  end if;

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (
    auth.uid(),
    coalesce(v_actor_email, 'admin@kronbergcapital.com'),
    'ADMIN_TX_CREATED',
    format('Created %s (%s) of $%s for user %s', p_type, v_ref, round(p_amount, 2), p_target_user_id)
  );

  return v_tx;
end;
$$;

create or replace function public.admin_update_transaction(
  p_tx_id uuid,
  p_type text default null,
  p_asset_symbol text default null,
  p_asset_name text default null,
  p_category text default null,
  p_amount numeric default null,
  p_units numeric default null,
  p_price_per_unit numeric default null,
  p_status text default null,
  p_payment_method text default null,
  p_reference_code text default null,
  p_notes text default null,
  p_created_at timestamptz default null
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.transactions;
  v_actor_email text;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  if p_amount is not null and p_amount <= 0 then
    raise exception 'Amount must be positive';
  end if;

  select email into v_actor_email from public.profiles where id = auth.uid();

  update public.transactions
  set type = coalesce(p_type, type),
      asset_symbol = case when p_asset_symbol is not null then nullif(trim(p_asset_symbol), '') else asset_symbol end,
      asset_name = coalesce(nullif(trim(p_asset_name), ''), asset_name),
      category = case when p_category is not null then nullif(trim(p_category), '') else category end,
      amount = coalesce(round(p_amount, 2), amount),
      units = coalesce(p_units, units),
      price_per_unit = coalesce(p_price_per_unit, price_per_unit),
      status = coalesce(p_status, status),
      payment_method = coalesce(nullif(trim(p_payment_method), ''), payment_method),
      reference_code = coalesce(nullif(trim(p_reference_code), ''), reference_code),
      notes = case when p_notes is not null then nullif(trim(p_notes), '') else notes end,
      created_at = coalesce(p_created_at, created_at)
  where id = p_tx_id
  returning * into v_tx;

  if not found then
    raise exception 'Transaction not found';
  end if;

  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (
    auth.uid(),
    coalesce(v_actor_email, 'admin@kronbergcapital.com'),
    'ADMIN_TX_EDITED',
    format('Modified transaction %s ($%s) [%s]', v_tx.reference_code, v_tx.amount, v_tx.status)
  );

  return v_tx;
end;
$$;

create or replace function public.admin_authorize_transaction(
  p_tx_id uuid,
  p_decision text
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.transactions;
  v_profile public.profiles;
  v_actor_email text;
  v_note text;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  if p_decision not in ('completed', 'rejected') then
    raise exception 'Decision must be completed or rejected';
  end if;

  select email into v_actor_email from public.profiles where id = auth.uid();

  select * into v_tx from public.transactions where id = p_tx_id for update;
  if not found then
    raise exception 'Transaction not found';
  end if;
  if v_tx.status <> 'pending' then
    raise exception 'Transaction has already been settled (%).', v_tx.status;
  end if;

  select * into v_profile from public.profiles where id = v_tx.user_id for update;
  if not found then
    raise exception 'Investor profile not found';
  end if;

  if p_decision = 'completed' then
    if v_tx.type in ('deposit', 'dividend', 'investment_sell') then
      update public.profiles
      set available_cash = available_cash + v_tx.amount,
          updated_at = now()
      where id = v_profile.id;
      v_note := coalesce(nullif(v_tx.notes, ''), 'Deposit settlement') || ' — Authorized & granted by administrator.';
    else
      if v_profile.available_cash < v_tx.amount then
        raise exception 'Insufficient investor cash balance ($%) to grant $% transaction.', v_profile.available_cash, v_tx.amount;
      end if;
      update public.profiles
      set available_cash = available_cash - v_tx.amount,
          updated_at = now()
      where id = v_profile.id;
      v_note := coalesce(nullif(v_tx.notes, ''), 'Outbound disbursement') || ' — Authorized & disbursed by administrator.';
    end if;

    update public.transactions
    set status = 'completed',
        notes = v_note
    where id = v_tx.id
    returning * into v_tx;

    insert into public.notifications (user_id, title, message, type)
    values (
      v_profile.id,
      case when v_tx.type = 'withdrawal' then 'Withdrawal Authorized & Dispatched' else 'Funds Authorized & Credited' end,
      format('Your %s of $%s (%s) has been authorized and settled on your ledger.', replace(v_tx.type, '_', ' '), v_tx.amount, v_tx.reference_code),
      'transaction'
    );

    insert into public.audit_logs (actor_user_id, actor_email, action, details)
    values (
      auth.uid(),
      coalesce(v_actor_email, 'admin@kronbergcapital.com'),
      'ADMIN_TX_AUTHORIZED',
      format('Authorized & granted %s %s ($%s) for %s', v_tx.type, v_tx.reference_code, v_tx.amount, v_profile.email)
    );
  else
    v_note := coalesce(nullif(v_tx.notes, ''), 'Request') || ' — Declined by administrator.';
    update public.transactions
    set status = 'rejected',
        notes = v_note
    where id = v_tx.id
    returning * into v_tx;

    insert into public.notifications (user_id, title, message, type)
    values (
      v_profile.id,
      'Settlement Request Declined',
      format('Your %s request of $%s (%s) was declined by treasury compliance.', replace(v_tx.type, '_', ' '), v_tx.amount, v_tx.reference_code),
      'transaction'
    );

    insert into public.audit_logs (actor_user_id, actor_email, action, details)
    values (
      auth.uid(),
      coalesce(v_actor_email, 'admin@kronbergcapital.com'),
      'ADMIN_TX_REJECTED',
      format('Declined %s %s ($%s) for %s', v_tx.type, v_tx.reference_code, v_tx.amount, v_profile.email)
    );
  end if;

  return v_tx;
end;
$$;

create or replace function public.admin_delete_transaction(p_tx_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_email text;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  select email into v_actor_email from public.profiles where id = auth.uid();

  delete from public.transactions where id = p_tx_id;
  insert into public.audit_logs (actor_user_id, actor_email, action, details)
  values (auth.uid(), coalesce(v_actor_email, 'admin@kronbergcapital.com'), 'ADMIN_TX_DELETED', format('Removed ledger transaction %s', p_tx_id));
  return true;
end;
$$;

create or replace function public.admin_upsert_holding(
  p_target_user_id uuid,
  p_asset_id text,
  p_units numeric,
  p_avg_buy_price numeric,
  p_current_price numeric default null,
  p_total_invested numeric default null,
  p_current_value numeric default null,
  p_last_updated timestamptz default null
)
returns public.portfolio_holdings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asset public.assets;
  v_holding public.portfolio_holdings;
  v_cur_price numeric;
  v_invested numeric;
  v_val numeric;
  v_pnl numeric;
  v_pnl_pct numeric;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;

  select * into v_asset from public.assets where id = p_asset_id;
  if not found then
    raise exception 'Asset not found';
  end if;

  v_cur_price := coalesce(p_current_price, v_asset.price);
  v_invested := coalesce(round(p_total_invested, 2), round(p_units * p_avg_buy_price, 2));
  v_val := coalesce(round(p_current_value, 2), round(p_units * v_cur_price, 2));
  v_pnl := round(v_val - v_invested, 2);
  v_pnl_pct := case when v_invested > 0 then round((v_pnl / v_invested) * 100, 4) else 0 end;

  insert into public.portfolio_holdings (
    user_id, asset_id, asset_symbol, asset_name, category,
    units, avg_buy_price, current_price, total_invested, current_value,
    unrealized_pnl, unrealized_pnl_percent, last_updated
  ) values (
    p_target_user_id, v_asset.id, v_asset.symbol, v_asset.name, v_asset.category,
    p_units, p_avg_buy_price, v_cur_price, v_invested, v_val,
    v_pnl, v_pnl_pct, coalesce(p_last_updated, now())
  )
  on conflict (user_id, asset_id) do update
  set units = excluded.units,
      avg_buy_price = excluded.avg_buy_price,
      current_price = excluded.current_price,
      total_invested = excluded.total_invested,
      current_value = excluded.current_value,
      unrealized_pnl = excluded.unrealized_pnl,
      unrealized_pnl_percent = excluded.unrealized_pnl_percent,
      last_updated = excluded.last_updated
  returning * into v_holding;

  return v_holding;
end;
$$;

create or replace function public.admin_update_holding(
  p_holding_id uuid,
  p_units numeric default null,
  p_avg_buy_price numeric default null,
  p_current_price numeric default null,
  p_total_invested numeric default null,
  p_current_value numeric default null,
  p_last_updated timestamptz default null
)
returns public.portfolio_holdings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.portfolio_holdings;
  v_holding public.portfolio_holdings;
  v_units numeric;
  v_avg numeric;
  v_cur numeric;
  v_invested numeric;
  v_val numeric;
  v_pnl numeric;
  v_pnl_pct numeric;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;

  select * into v_existing from public.portfolio_holdings where id = p_holding_id;
  if not found then
    raise exception 'Holding record not found';
  end if;

  v_units := coalesce(p_units, v_existing.units);
  v_avg := coalesce(p_avg_buy_price, v_existing.avg_buy_price);
  v_cur := coalesce(p_current_price, v_existing.current_price);
  v_invested := coalesce(round(p_total_invested, 2), round(v_units * v_avg, 2));
  v_val := coalesce(round(p_current_value, 2), round(v_units * v_cur, 2));
  v_pnl := round(v_val - v_invested, 2);
  v_pnl_pct := case when v_invested > 0 then round((v_pnl / v_invested) * 100, 4) else 0 end;

  update public.portfolio_holdings
  set units = v_units,
      avg_buy_price = v_avg,
      current_price = v_cur,
      total_invested = v_invested,
      current_value = v_val,
      unrealized_pnl = v_pnl,
      unrealized_pnl_percent = v_pnl_pct,
      last_updated = coalesce(p_last_updated, now())
  where id = p_holding_id
  returning * into v_holding;

  return v_holding;
end;
$$;

create or replace function public.admin_delete_holding(p_holding_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  delete from public.portfolio_holdings where id = p_holding_id;
  return true;
end;
$$;

create or replace function public.admin_create_contract(
  p_target_user_id uuid,
  p_account_plan_type text,
  p_tier_name text,
  p_plan_title text,
  p_principal_amount numeric,
  p_daily_rate_percent numeric,
  p_duration_days integer,
  p_projected_profit numeric default null,
  p_projected_final_payout numeric default null,
  p_start_date timestamptz default null,
  p_maturity_date timestamptz default null,
  p_status text default 'active',
  p_reference_code text default null
)
returns public.managed_contracts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contract public.managed_contracts;
  v_profit numeric;
  v_payout numeric;
  v_start timestamptz;
  v_mat timestamptz;
  v_ref text;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;

  v_profit := coalesce(round(p_projected_profit, 2), round(p_principal_amount * (p_daily_rate_percent / 100) * p_duration_days, 2));
  v_payout := coalesce(round(p_projected_final_payout, 2), round(p_principal_amount + v_profit, 2));
  v_start := coalesce(p_start_date, now());
  v_mat := coalesce(p_maturity_date, v_start + make_interval(days => p_duration_days));
  v_ref := coalesce(nullif(trim(p_reference_code), ''), 'IDX-' || right(extract(epoch from now())::bigint::text, 6) || '-' || upper(p_account_plan_type));

  insert into public.managed_contracts (
    user_id, program_type, plan_title, account_plan_type, tier_name, currency,
    principal_amount, projected_final_payout, projected_profit, daily_rate_percent,
    duration_days, start_date, maturity_date, status, reference_code
  ) values (
    p_target_user_id, 'index_fund', p_plan_title, p_account_plan_type, p_tier_name, 'EUR',
    round(p_principal_amount, 2), v_payout, v_profit, p_daily_rate_percent,
    p_duration_days, v_start, v_mat, case when p_status = 'matured' then 'matured' else 'active' end, v_ref
  )
  returning * into v_contract;

  return v_contract;
end;
$$;

create or replace function public.admin_update_contract(
  p_contract_id uuid,
  p_account_plan_type text default null,
  p_tier_name text default null,
  p_plan_title text default null,
  p_principal_amount numeric default null,
  p_daily_rate_percent numeric default null,
  p_duration_days integer default null,
  p_projected_profit numeric default null,
  p_projected_final_payout numeric default null,
  p_start_date timestamptz default null,
  p_maturity_date timestamptz default null,
  p_status text default null,
  p_reference_code text default null
)
returns public.managed_contracts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contract public.managed_contracts;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;

  update public.managed_contracts
  set account_plan_type = coalesce(p_account_plan_type, account_plan_type),
      tier_name = coalesce(nullif(trim(p_tier_name), ''), tier_name),
      plan_title = coalesce(nullif(trim(p_plan_title), ''), plan_title),
      principal_amount = coalesce(round(p_principal_amount, 2), principal_amount),
      daily_rate_percent = coalesce(p_daily_rate_percent, daily_rate_percent),
      duration_days = coalesce(p_duration_days, duration_days),
      projected_profit = coalesce(round(p_projected_profit, 2), projected_profit),
      projected_final_payout = coalesce(round(p_projected_final_payout, 2), projected_final_payout),
      start_date = coalesce(p_start_date, start_date),
      maturity_date = coalesce(p_maturity_date, maturity_date),
      status = case when p_status in ('active', 'matured') then p_status else status end,
      reference_code = coalesce(nullif(trim(p_reference_code), ''), reference_code)
  where id = p_contract_id
  returning * into v_contract;

  if not found then
    raise exception 'Contract not found';
  end if;

  return v_contract;
end;
$$;

create or replace function public.admin_delete_contract(p_contract_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  delete from public.managed_contracts where id = p_contract_id;
  return true;
end;
$$;

create or replace function public.admin_send_notification(
  p_target_user_id uuid,
  p_title text,
  p_message text,
  p_type text default 'announcement'
)
returns public.notifications
language plpgsql
security definer
set search_path = public
as $$
declare
  v_notif public.notifications;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  insert into public.notifications (user_id, title, message, type)
  values (p_target_user_id, p_title, p_message, p_type)
  returning * into v_notif;
  return v_notif;
end;
$$;

create or replace function public.admin_create_announcement(
  p_title text,
  p_content text,
  p_category text default 'Market Intelligence',
  p_priority text default 'high'
)
returns public.announcements
language plpgsql
security definer
set search_path = public
as $$
declare
  v_anc public.announcements;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required';
  end if;
  insert into public.announcements (title, content, category, priority)
  values (p_title, p_content, p_category, p_priority)
  returning * into v_anc;
  return v_anc;
end;
$$;

-- ============================================================================
-- INITIAL INSTITUTIONAL ASSETS & ANNOUNCEMENTS SEED
-- ============================================================================
insert into public.assets (
  id, symbol, name, category, price, change_24h, change_24h_percent, market_cap, volume_24h,
  description, min_investment, risk_level, historical_yield, legal_jurisdiction, is_live_api
) values
  ('eq-aapl', 'AAPL', 'Apple Inc. Institutional Common', 'stocks', 232.40, 3.15, 1.37, '$3.52 Trillion', '48.2M shares', 'Premier global consumer technology, enterprise services and spatial computing enterprise with robust cash generation and share repurchase programs.', 500, 'Moderate', '0.52% div + 14.8% annualized', 'United States (NASDAQ / SEC)', false),
  ('eq-msft', 'MSFT', 'Microsoft Corporation', 'stocks', 428.90, -2.10, -0.49, '$3.18 Trillion', '21.5M shares', 'Global cloud infrastructure, enterprise artificial intelligence orchestration, productivity software and operating systems flagship.', 500, 'Conservative', '0.75% div + 18.2% annualized', 'United States (NASDAQ / SEC)', false),
  ('eq-lvmh', 'MC.PA', 'LVMH Moët Hennessy Louis Vuitton', 'stocks', 685.20, 8.40, 1.24, '€342 Billion', '412K shares', 'The world leader in luxury heritage goods spanning haute horlogerie, leather crafts, wines and selective retailing.', 1000, 'Moderate', '1.92% div + 11.4% annualized', 'France (Euronext Paris / AMF)', false),
  ('eq-tsm', 'TSM', 'Taiwan Semiconductor Manufacturing Co.', 'stocks', 198.60, 5.80, 3.01, '$1.03 Trillion', '16.8M shares', 'Sole premier fabricator of advanced 3nm and 2nm semiconductor nodes driving hyperscale artificial intelligence and global silicon compute.', 500, 'Moderate', '1.2% div + 32.5% annualized', 'Taiwan / NYSE ADR (SEC)', false),
  ('re-mayfair', 'RE-MAYF', 'Mayfair Grosvenor Commercial Reserve', 'real_estate', 2540.00, 0.85, 0.03, '£185 Million', 'Fractional Institutional', 'Prime Grade-A heritage commercial headquarters and luxury private banking suites in central London Mayfair. Long-term triple-net institutional leases.', 5000, 'Conservative', '6.4% Net Rental Yield', 'United Kingdom (FCA Compliant REIT Trust)', false),
  ('re-zurich', 'RE-ZUR', 'Zurich Financial Center Tower', 'real_estate', 3820.00, 2.10, 0.05, 'CHF 240 Million', 'Private Placement', 'Trophy sustainable office tower in Zurich West, leased to international Swiss private banks, fintech headquarters and diplomatic consulates.', 10000, 'Conservative', '5.1% Net Distributable Yield', 'Switzerland (FINMA Approved Fund)', false),
  ('re-hudson', 'RE-HUD', 'Manhattan Hudson Yards Luxury Residences', 'real_estate', 1890.00, 3.40, 0.18, '$210 Million', 'Tier-1 Syndication', 'High-yield residential condominium portfolio offering luxury long-term corporate rentals in New York City with concierge private club amenities.', 5000, 'Moderate', '7.2% Net Cash-on-Cash', 'United States (Delaware Statutory Trust / SEC Reg D)', false),
  ('cn-curaleaf', 'CURLF', 'Curaleaf Holdings Multi-State Operator', 'cannabis', 4.85, 0.22, 4.75, '$3.45 Billion', '1.8M shares', 'Leading multi-state licensed cannabis operator with integrated pharmaceutical cultivation, proprietary genetic strains, and extensive retail dispensaries across compliant US states.', 1000, 'Aggressive', '18.4% Revenue CAGR', 'US State Regulated (State Licensure / CSE Listed)', false),
  ('cn-tilray', 'TLRY', 'Tilray Brands Global Medical Bio', 'cannabis', 2.18, 0.08, 3.81, '$1.82 Billion', '8.4M shares', 'Global GMP-certified pharmaceutical cannabis operator supplying medicinal grade formulations to European hospitals, research institutions, and national healthcare systems.', 500, 'Aggressive', '14.2% International Growth', 'European Union (BfArM Germany / Infarmed Portugal / NASDAQ)', false),
  ('cn-green', 'GTBIF', 'Green Thumb Industries Cultivation Trust', 'cannabis', 12.60, 0.45, 3.70, '$2.98 Billion', '720K shares', 'Institutional cannabis consumer packaged goods manufacturer and licensed dispensary chain operating with consecutive quarters of positive GAAP operating income.', 1000, 'Moderate', '9.8% EBITDA Margin Expansion', 'United States (OTCQX / State Cannabis Regulatory Boards)', false),
  ('cr-btc', 'BTC', 'Bitcoin Institutional Custody', 'crypto', 94850.00, 1840.00, 1.98, '$1.87 Trillion', '$38.4 Billion', 'Decentralized digital monetary store of value and macro hedge. Held in 100% offline cold-storage cryptographic custody with multi-signature governance.', 500, 'Moderate', '+64.2% Past 12 Months', 'Global Institutional Custody (SEC Spot ETF Regulated)', true),
  ('cr-eth', 'ETH', 'Ethereum Staking & Reserve', 'crypto', 3420.00, 78.50, 2.35, '$412 Billion', '$19.2 Billion', 'The foundation layer of decentralized finance, smart contract settlement, and tokenized real-world assets. Generates native proof-of-stake validator yield.', 500, 'Moderate', '3.8% Staking Yield + Capital Growth', 'Global Spot ETF & Staking Custody', true),
  ('cr-sol', 'SOL', 'Solana High-Performance Network', 'crypto', 215.40, 8.60, 4.16, '$101 Billion', '$6.8 Billion', 'High-throughput layer-1 blockchain architecture processing 3,000+ real-time transactions per second for decentralized trading and institutional settlement.', 500, 'Aggressive', '6.9% Staking Yield', 'Global Institutional Prime Custody', true),
  ('fx-eurusd', 'EUR/USD', 'Euro / US Dollar Sovereign Pair', 'forex', 1.0842, -0.0018, -0.17, '$6.6T Daily Market', 'Tier-1 Interbank Deep Liquidity', 'The premier global currency pair reflecting macroeconomic policy differentials between the European Central Bank and the US Federal Reserve.', 1000, 'Conservative', 'Spread Arbitrage & Carry Trade', 'Global Interbank CLS Settlement', true),
  ('fx-gbpusd', 'GBP/USD', 'British Pound / US Dollar (Cable)', 'forex', 1.2985, 0.0032, 0.25, '$1.2T Daily Market', 'Bank of England Direct Prime', 'High-liquidity sovereign currency pair tracking British fiscal policy, trade balances, and transatlantic monetary flows.', 1000, 'Moderate', 'Macro Systematic Trend Strategy', 'United Kingdom / US Regulated Exchanges', true),
  ('fx-usdjpy', 'USD/JPY', 'US Dollar / Japanese Yen', 'forex', 153.40, 0.62, 0.41, '$1.4T Daily Volume', 'Bank of Japan Flow', 'Prime Asian session liquidity pair heavily utilized for global carry trading and international trade treasury hedging.', 1000, 'Moderate', 'Interest Rate Differential Yield', 'Tokyo / New York Financial Markets', true),
  ('tb-pnw', 'TB-PNW', 'Pacific Northwest Douglas Fir Trust', 'timber', 1450.00, 1.20, 0.08, '$240 Million', 'FSC-Certified Institutional Allocation', 'Over 68,000 acres of high-yield commercial Douglas fir timberlands across Oregon and Washington state. Harvest cycles synchronized with building lumber futures plus verified carbon sequestration credits.', 5000, 'Conservative', '7.8% Combined (Biological Growth + Carbon Offsets)', 'United States (FSC / SFI Sustainable Forestry Certified)', false),
  ('tb-nordic', 'TB-NORD', 'Nordic Sustainable Sylviculture Fund', 'timber', 2180.00, 3.10, 0.14, '€310 Million', 'PEFC Certified Core', 'Precision Nordic forestry management across Sweden and Finland supplying high-grade structural timber and sustainable bio-materials with sovereign environmental stewardship.', 10000, 'Conservative', '6.8% Net Annualized Yield', 'European Union (Sweden / Finland Forest Agency)', false),
  ('tb-nzpine', 'TB-NZP', 'New Zealand Radiata Pine Plantation', 'timber', 980.00, 1.40, 0.14, 'NZD 190 Million', 'ETS Registered', 'Rapid-growth Pinus radiata timberland in New Zealand with registered participation in the national Emissions Trading Scheme (NZ ETS) generating annual carbon unit distributions.', 5000, 'Moderate', '8.4% Net Yield (Timber + NZU Carbon Units)', 'New Zealand (Overseas Investment Office Compliant)', false),
  ('cm-gold', 'XAU/USD', 'Fine Gold Bullion 999.9 LBMA Good Delivery', 'commodities', 2715.50, 18.20, 0.67, '$17.4 Trillion Global Vaults', 'LBMA Daily Clearing $42B', 'Physical allocated investment-grade gold bars (999.9 fine) held in allocated segregated vaults in Zurich and London with unencumbered individual bar registry.', 1000, 'Conservative', '+26.8% Past 12 Months', 'Switzerland / United Kingdom (LBMA Certified Vaults)', false),
  ('cm-silver', 'XAG/USD', 'Physical Silver 999 Investment Reserve', 'commodities', 32.40, 0.65, 2.05, '$1.6 Trillion', 'COMEX Active Contract', 'Dual-purpose precious metal benefiting from sovereign wealth monetary hedge status and essential industrial demand across solar photovoltaics and electric vehicles.', 500, 'Moderate', '+34.5% Past 12 Months', 'LBMA / COMEX Depository Vaults', false),
  ('cm-oil', 'BRENT', 'Brent Crude Oil Benchmark Blend', 'commodities', 76.80, -0.45, -0.58, '$2.8 Trillion Annual Trade', 'ICE Brent Futures 1.2M Contracts', 'The international pricing benchmark for crude oil extracted from the North Sea, governing over two-thirds of the world’s internationally traded crude oil supplies.', 1000, 'Moderate', 'Futures Roll Yield + Macro Cycle', 'United Kingdom (ICE Futures Europe / CFTC)', false),
  ('cm-copper', 'HG-COPPER', 'High Grade Copper Grade A Cathodes', 'commodities', 4.38, 0.09, 2.10, 'LME Global Warehouses', 'COMEX / LME High Volume', 'The essential red metal of global electrification, power grids, renewable wind farms, and next-generation artificial intelligence data center power distribution.', 500, 'Moderate', '+19.2% Electrification Super-cycle', 'London Metal Exchange (LME)', false)
on conflict do nothing;

insert into public.announcements (title, content, category, priority)
select
  'Q3 Global Asset Allocation & Macro Stewardship Report Published',
  'Our investment committee has issued its quarterly macro thesis outlining sustained positioning across real-world assets, sovereign gold hedges, and high-yield real estate reserves.',
  'Market Intelligence',
  'high'
where not exists (select 1 from public.announcements);


-- Synchronize Better Auth identity records with the compatibility auth.users table.
create or replace function public.sync_better_auth_user_to_auth_users()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if tg_op = 'DELETE' then
    delete from auth.users where id = old.id::uuid;
    return old;
  end if;

  if new.id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'Better Auth user IDs must be UUIDs for the existing application schema';
  end if;

  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
  values (
    new.id::uuid,
    new.email,
    case when new."emailVerified" then coalesce(new."updatedAt", now()) else null end,
    jsonb_strip_nulls(jsonb_build_object(
      'full_name', new.name,
      'phone', new.phone,
      'country', new.country,
      'referral_code', new."referralCode"
    ))
  )
  on conflict (id) do update set
    email = excluded.email,
    email_confirmed_at = excluded.email_confirmed_at,
    raw_user_meta_data = excluded.raw_user_meta_data;

  return new;
end;
$$;

drop trigger if exists neon_auth_user_sync on public."user";
create trigger neon_auth_user_sync
  after insert or update of email, "emailVerified", name, phone, country, "referralCode" or delete
  on public."user"
  for each row execute function public.sync_better_auth_user_to_auth_users();

-- RLS is evaluated as a non-owner role for user-scoped server queries.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'kronberg_app') then
    create role kronberg_app nologin;
  end if;
  execute format('grant kronberg_app to %I', current_user);
end
$$;
grant usage on schema public, auth to kronberg_app;
grant select, insert, update, delete on all tables in schema public to kronberg_app;
grant usage, select on all sequences in schema public to kronberg_app;
grant execute on all functions in schema public, auth to kronberg_app;

COMMIT;

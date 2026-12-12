import 'dotenv/config';
import process from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { Pool } from 'pg';
import type { Pool as PgPool } from 'pg';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { auth } from './src/lib/auth-server.ts';
import { NeonDatabaseClient } from './src/lib/neon-db.ts';
import { INITIAL_ASSETS } from './src/services/marketData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();
const SYSTEM_ADMIN_ID = '00000000-0000-0000-0000-000000000001';
const SYSTEM_ADMIN_EMAIL = 'system-admin@kronberg.local';
const ADMIN_ACCESS_COOKIE = 'kronberg_admin_access';
const ADMIN_ACCESS_TTL_MS = 8 * 60 * 60 * 1000;
const ADMIN_PASSCODE_ATTEMPT_LIMIT = 5;
const ADMIN_PASSCODE_WINDOW_MS = 15 * 60 * 1000;
const adminPasscodeAttempts = new Map<string, { count: number; windowStartedAt: number; blockedUntil: number }>();
const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const neonPool: PgPool | null = DATABASE_URL
  ? new Pool({ connectionString: DATABASE_URL, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 })
  : null;
const isServiceRoleConfigured = Boolean(neonPool);
const isNeonConfiguredServer = Boolean(neonPool);
const neonAdminDb: NeonDatabaseClient | null = neonPool ? new NeonDatabaseClient(neonPool) : null;
function createUserScopedClient(userId: string): NeonDatabaseClient | null {
  return neonPool ? new NeonDatabaseClient(neonPool, userId) : null;
}

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  country: string;
  role: 'user' | 'admin';
  is_verified: boolean;
  kyc_status: 'unsubmitted' | 'pending' | 'verified' | 'rejected';
  kyc_document_type: string | null;
  kyc_submitted_at: string | null;
  two_factor_enabled: boolean;
  avatar: string | null;
  referral_code: string | null;
  available_cash: number;
  created_at: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: { id: string; email: string };
  profile?: ProfileRow;
  db?: NeonDatabaseClient;
  isServiceRole?: boolean;
}

function mapAssetToDbRow(asset: (typeof INITIAL_ASSETS)[number]) {
  return {
    id: asset.id,
    symbol: asset.symbol,
    name: asset.name,
    category: asset.category,
    price: asset.price,
    change_24h: asset.change24h,
    change_24h_percent: asset.change24hPercent,
    market_cap: asset.marketCap || null,
    volume_24h: asset.volume24h || null,
    description: asset.description,
    min_investment: asset.minInvestment,
    risk_level: asset.riskLevel,
    historical_yield: asset.historicalYield || null,
    legal_jurisdiction: asset.legalJurisdiction || null,
    is_live_api: Boolean(asset.isLiveApi),
    specifications: asset.specifications || {},
    historical_data: asset.historicalData || [],
  };
}

function mapDbRowToAsset(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    symbol: String(row.symbol),
    name: String(row.name),
    category: String(row.category),
    price: Number(row.price),
    change24h: Number(row.change_24h || 0),
    change24hPercent: Number(row.change_24h_percent || 0),
    marketCap: row.market_cap ? String(row.market_cap) : undefined,
    volume24h: row.volume_24h ? String(row.volume_24h) : undefined,
    description: String(row.description),
    minInvestment: Number(row.min_investment || 500),
    riskLevel: String(row.risk_level || 'Moderate'),
    historicalYield: row.historical_yield ? String(row.historical_yield) : undefined,
    legalJurisdiction: row.legal_jurisdiction ? String(row.legal_jurisdiction) : undefined,
    isLiveApi: Boolean(row.is_live_api),
    specifications: (row.specifications as Record<string, string>) || {},
    historicalData: Array.isArray(row.historical_data)
      ? (row.historical_data as Array<{ date: string; price: number }>)
      : [],
  };
}

async function ensureAssetsSeeded() {
  if (!neonAdminDb) return;
  const { count, error } = await neonAdminDb
    .from('assets')
    .select('id', { count: 'exact', head: true });

  if (error) {
    console.warn('[Neon] Unable to inspect public.assets:', error.message);
    return;
  }

  if ((count ?? 0) === 0) {
    const rows = INITIAL_ASSETS.map(mapAssetToDbRow);
    const { error: upsertErr } = await neonAdminDb
      .from('assets')
      .upsert(rows, { onConflict: 'id' });
    if (upsertErr) {
      console.warn('[Neon] Asset catalog seed warning:', upsertErr.message);
    } else {
      console.log(`[Neon] Seeded ${rows.length} institutional asset offerings.`);
    }
  }
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!neonPool) { res.status(503).json({ error: 'Neon database is not configured.' }); return; }
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session?.user) { res.status(401).json({ error: 'Sign in to continue.' }); return; }
    const userId = session.user.id;
    const email = session.user.email.toLowerCase();
    const db = createUserScopedClient(userId)!;
    const { data: existingProfile } = await db.from('profiles').select('*').eq('id', userId).maybeSingle();
    let profile = existingProfile;
    if (!profile) {
      const { data: provisioned, error } = await neonAdminDb!.from('profiles').insert({
        id: userId,
        full_name: session.user.name || email.split('@')[0] || 'Investor',
        email,
        phone: (session.user as any).phone || '',
        country: (session.user as any).country || 'United Kingdom',
        role: 'user',
        is_verified: Boolean(session.user.emailVerified),
        kyc_status: 'unsubmitted',
        two_factor_enabled: false,
        referral_code: (session.user as any).referralCode || null,
        available_cash: 0,
      }).select('*').single();
      if (error || !provisioned) { res.status(403).json({ error: 'Investor profile could not be provisioned.' }); return; }
      profile = provisioned;
    }
    if (String((session.user as any).role || 'user') !== profile.role) {
      await neonAdminDb!.from('user').update({ role: profile.role, updatedAt: new Date().toISOString() }).eq('id', userId);
    }
    req.authUser = { id: userId, email };
    req.profile = profile as ProfileRow;
    req.db = db;
    req.isServiceRole = profile.role === 'admin';
    next();
  } catch (error) {
    console.error('[Neon Auth] Session lookup failed:', error);
    res.status(401).json({ error: 'Unable to verify the current session.' });
  }
}

function adminAccessSignature(timestamp: string): string | null {
  const secret = (process.env.BETTER_AUTH_SECRET || '').trim();
  return secret ? createHmac('sha256', secret).update(`${timestamp}.admin`).digest('hex') : null;
}

function hasAdminPasscodeAccess(req: Request): boolean {
  const cookie = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_ACCESS_COOKIE}=`))
    ?.slice(ADMIN_ACCESS_COOKIE.length + 1);
  if (!cookie) return false;

  const [timestamp, signature] = cookie.split('.');
  const issuedAt = Number(timestamp);
  if (!timestamp || !signature || !Number.isSafeInteger(issuedAt)) return false;
  const age = Date.now() - issuedAt;
  if (age < 0 || age > ADMIN_ACCESS_TTL_MS || !/^[a-f0-9]{64}$/.test(signature)) return false;

  const expected = adminAccessSignature(timestamp);
  if (!expected) return false;
  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'));
}

async function resolveAdminActorProfile(): Promise<ProfileRow | null> {
  if (!neonPool || !neonAdminDb) return null;
  const { data: existing } = await neonAdminDb
    .from('profiles')
    .select('*')
    .eq('role', 'admin')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (existing) return existing as ProfileRow;

  await neonPool.query(
    `INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data)
     VALUES ($1, $2, now(), '{"full_name":"System Administrator"}'::jsonb)
     ON CONFLICT (id) DO NOTHING`,
    [SYSTEM_ADMIN_ID, SYSTEM_ADMIN_EMAIL]
  );
  await neonPool.query(
    `INSERT INTO public.profiles (id, full_name, email, phone, country, role, is_verified, kyc_status, two_factor_enabled, available_cash)
     VALUES ($1, 'System Administrator', $2, '', 'United Kingdom', 'admin', true, 'verified', false, 0)
     ON CONFLICT (id) DO NOTHING`,
    [SYSTEM_ADMIN_ID, SYSTEM_ADMIN_EMAIL]
  );
  const { data: created } = await neonAdminDb
    .from('profiles')
    .select('*')
    .eq('id', SYSTEM_ADMIN_ID)
    .maybeSingle();
  return (created as ProfileRow) || null;
}

async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!neonPool) {
    res.status(503).json({ error: 'Neon database is not configured.' });
    return;
  }
  if (!hasAdminPasscodeAccess(req)) {
    res.status(403).json({ error: 'Enter the administrator passcode to continue.' });
    return;
  }
  try {
    const adminProfile = await resolveAdminActorProfile();
    if (!adminProfile) {
      res.status(503).json({ error: 'Administrator workspace is unavailable.' });
      return;
    }
    req.authUser = { id: adminProfile.id, email: adminProfile.email };
    req.profile = adminProfile;
    req.db = createUserScopedClient(adminProfile.id)!;
    req.isServiceRole = true;
    next();
  } catch (error) {
    console.error('[Admin Passcode] Failed to resolve administrator context:', error);
    res.status(500).json({ error: 'Unable to initialize administrator session.' });
  }
}

export async function createApp() {
  const app = express();
  app.get('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ profile: req.profile });
  });
  app.all('/api/auth/*', toNodeHandler(auth));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/admin/access', async (req: Request, res: Response) => {
    const unlocked = hasAdminPasscodeAccess(req);
    const adminProfile = unlocked ? await resolveAdminActorProfile() : null;
    res.json({ unlocked, adminProfile });
  });
  app.post('/api/admin/access/verify', async (req: Request, res: Response) => {
    if (!ADMIN_PASSCODE) {
      res.status(503).json({ error: 'Administrator passcode is not configured on the server.' });
      return;
    }

    const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let attempts = adminPasscodeAttempts.get(clientKey);
    if (!attempts || now - attempts.windowStartedAt >= ADMIN_PASSCODE_WINDOW_MS) {
      attempts = { count: 0, windowStartedAt: now, blockedUntil: 0 };
    }
    if (attempts.blockedUntil > now) {
      res.status(429).json({ error: 'Too many attempts. Try again later.' });
      return;
    }

    const supplied = createHash('sha256').update(typeof req.body?.passcode === 'string' ? req.body.passcode : '').digest();
    const expected = createHash('sha256').update(ADMIN_PASSCODE).digest();
    const matches = timingSafeEqual(supplied, expected);
    if (!matches) {
      attempts.count += 1;
      if (attempts.count >= ADMIN_PASSCODE_ATTEMPT_LIMIT) {
        attempts.blockedUntil = now + ADMIN_PASSCODE_WINDOW_MS;
      }
      adminPasscodeAttempts.set(clientKey, attempts);
      res.status(401).json({ error: 'Passcode was not accepted.' });
      return;
    }

    adminPasscodeAttempts.delete(clientKey);
    const timestamp = String(now);
    const signature = adminAccessSignature(timestamp);
    if (!signature) {
      res.status(503).json({ error: 'Administrator access is not configured securely.' });
      return;
    }
    const adminProfile = await resolveAdminActorProfile();
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${ADMIN_ACCESS_COOKIE}=${timestamp}.${signature}; Max-Age=${ADMIN_ACCESS_TTL_MS / 1000}; HttpOnly; SameSite=Strict; Path=/${secure}`,
    );
    res.json({ unlocked: true, adminProfile });
  });

  const allowedTables = new Set(['profiles', 'assets', 'portfolio_holdings', 'transactions', 'managed_contracts', 'notifications', 'announcements', 'watchlist', 'audit_logs', 'advisory_inquiries']);
  const allowedRpcs = new Set(['submit_user_kyc', 'set_two_factor_state', 'update_user_profile', 'execute_deposit', 'execute_withdrawal', 'execute_asset_order', 'execute_managed_contract', 'admin_update_profile', 'admin_update_kyc', 'admin_revalue_asset', 'admin_authorize_transaction', 'admin_create_transaction', 'admin_update_transaction', 'admin_delete_transaction', 'admin_upsert_holding', 'admin_update_holding', 'admin_delete_holding', 'admin_create_contract', 'admin_update_contract', 'admin_delete_contract', 'admin_send_notification', 'admin_create_announcement']);
  app.post('/api/db/query', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    if (!req.db || !allowedTables.has(body.table) || !['select', 'insert', 'upsert', 'update', 'delete'].includes(body.action)) { res.status(400).json({ error: 'Unsupported database query.' }); return; }
    if (['update', 'delete'].includes(body.action) && (!Array.isArray(body.filters) || !body.filters.length)) { res.status(400).json({ error: 'Scoped filters are required for updates and deletes.' }); return; }
    const filters = Array.isArray(body.filters) ? body.filters : [];
    let query: any = req.db.from(body.table);
    if (body.action === 'insert') query = query.insert(body.payload);
    else if (body.action === 'upsert') query = query.upsert(body.payload, { onConflict: body.conflict });
    else if (body.action === 'update') query = query.update(body.payload);
    else if (body.action === 'delete') query = query.delete();
    else query = query.select(body.columns || '*', { count: body.count ? 'exact' : undefined, head: body.head });
    for (const filter of filters) query = query.eq(String(filter.column), filter.value);
    if (body.sort) query = query.order(String(body.sort.column), { ascending: body.sort.ascending !== false });
    if (Number.isFinite(body.limit) && body.limit > 0) query = query.limit(body.limit);
    if (body.single === 'single') query = query.single(); else if (body.single === 'maybe') query = query.maybeSingle();
    const result = await query;
    res.status(result.error ? 400 : 200).json(result);
  });
  app.post('/api/db/rpc', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const name = String(req.body?.name || '');
    if (!req.db || !allowedRpcs.has(name)) { res.status(400).json({ error: 'Unsupported database function.' }); return; }
    if (name.startsWith('admin_') && !hasAdminPasscodeAccess(req)) { res.status(403).json({ error: 'Administrator passcode is required.' }); return; }
    const result = await req.db.rpc(name, req.body?.args || {});
    res.status(result.error ? 400 : 200).json(result);
  });

  // --------------------------------------------------------------------------
  // HEALTH & ASSET CATALOG ROUTES
  // --------------------------------------------------------------------------
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      neonPostgresConfigured: Boolean(neonPool),
      neonConfigured: isNeonConfiguredServer,
      serviceRoleConfigured: isServiceRoleConfigured,
      adminPasscodeConfigured: Boolean(ADMIN_PASSCODE),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health/neon', async (_req: Request, res: Response) => {
    if (!neonPool) {
      res.status(503).json({ ok: false, service: 'neon-postgres', error: 'DATABASE_URL is not configured.' });
      return;
    }

    try {
      const { rows } = await neonPool.query<{ ok: number; database: string }>(
        'SELECT 1 AS ok, current_database() AS database'
      );
      res.json({ ok: rows[0]?.ok === 1, service: 'neon-postgres', database: rows[0]?.database });
    } catch (error) {
      console.error('[Neon] Health check failed:', error);
      res.status(503).json({ ok: false, service: 'neon-postgres', error: 'Database connection failed.' });
    }
  });

  const seedDemoPortfolioForUser = async (userId: string) => {
    if (!neonAdminDb) return;
    await ensureAssetsSeeded();

    const nowIso = new Date().toISOString();
    const demoHoldings = [
      {
        user_id: userId,
        asset_id: 'eq-aapl',
        asset_symbol: 'AAPL',
        asset_name: 'Apple Inc. Institutional Common',
        category: 'stocks',
        units: 80,
        avg_buy_price: 210.0,
        current_price: 232.4,
        total_invested: 16800.0,
        current_value: 18592.0,
        unrealized_pnl: 1792.0,
        unrealized_pnl_percent: 10.67,
        last_updated: nowIso,
      },
      {
        user_id: userId,
        asset_id: 're-mayfair',
        asset_symbol: 'RE-MAYF',
        asset_name: 'Mayfair Grosvenor Commercial Reserve',
        category: 'real_estate',
        units: 30,
        avg_buy_price: 2420.0,
        current_price: 2540.0,
        total_invested: 72600.0,
        current_value: 76200.0,
        unrealized_pnl: 3600.0,
        unrealized_pnl_percent: 4.96,
        last_updated: nowIso,
      },
      {
        user_id: userId,
        asset_id: 'cm-gold',
        asset_symbol: 'XAU/USD',
        asset_name: 'London Bullion Vault Allocated Gold',
        category: 'commodities',
        units: 35,
        avg_buy_price: 2540.0,
        current_price: 2742.8,
        total_invested: 88900.0,
        current_price_fix: undefined,
        current_value: 95998.0,
        unrealized_pnl: 7098.0,
        unrealized_pnl_percent: 7.98,
        last_updated: nowIso,
      },
    ].map(({ current_price_fix: _ignore, ...rest }) => rest);

    await neonAdminDb.from('portfolio_holdings').upsert(demoHoldings, { onConflict: 'user_id,asset_id' });

    await neonAdminDb.from('transactions').insert([
      {
        user_id: userId,
        type: 'deposit',
        asset_name: 'Institutional Wire Settlement (Demo Capital)',
        amount: 250000.0,
        status: 'completed',
        payment_method: 'CHAPS / SWIFT Interbank',
        reference_code: `KCG-DEP-${Math.floor(100000 + Math.random() * 900000)}`,
        notes: 'Initial demo portfolio funding',
        created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
      },
      {
        user_id: userId,
        type: 'investment_buy',
        asset_symbol: 'XAU/USD',
        asset_name: 'London Bullion Vault Allocated Gold',
        category: 'commodities',
        amount: 88900.0,
        units: 35,
        price_per_unit: 2540.0,
        status: 'completed',
        payment_method: 'Portfolio Reserve',
        reference_code: `KCG-XAU-${Math.floor(100000 + Math.random() * 900000)}`,
        created_at: new Date(Date.now() - 86400000 * 9).toISOString(),
      },
    ]);

    const startDate = new Date(Date.now() - 86400000 * 2).toISOString();
    const maturityDate = new Date(Date.now() + 86400000 * 5).toISOString();
    await neonAdminDb.from('managed_contracts').insert({
      user_id: userId,
      program_type: 'index_fund',
      plan_title: 'Personal Account — Tier 2',
      account_plan_type: 'personal',
      tier_name: 'Tier 2',
      currency: 'EUR',
      principal_amount: 3000,
      projected_final_payout: 3735,
      projected_profit: 735,
      daily_rate_percent: 3.5,
      duration_days: 7,
      start_date: startDate,
      maturity_date: maturityDate,
      status: 'active',
      reference_code: `KCG-IDX-${Math.floor(100000 + Math.random() * 900000)}`,
    });
  };

  app.post('/api/account/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) { res.status(401).json({ error: 'Sign in to continue.' }); return; }
    const body = req.body || {};
    const { data, error } = await req.db.rpc('update_user_profile', { p_full_name: String(body.fullName || '').trim(), p_phone: String(body.phone || '').trim(), p_country: String(body.country || '').trim() });
    if (error || !data) { res.status(400).json({ error: error?.message || 'Unable to update profile.' }); return; }
    res.json({ profile: data });
  });

  app.post('/api/account/kyc', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) { res.status(401).json({ error: 'Sign in to continue.' }); return; }
    const body = req.body || {};
    const doc = String(body.documentNumber || '').trim();
    const docType = String(body.documentType || '').trim();
    if (!doc || !docType) { res.status(400).json({ error: 'Document type and number are required.' }); return; }
    const { data, error } = await req.db.rpc('submit_user_kyc', { p_doc_type: docType, p_doc_number: doc });
    if (error || !data) { res.status(400).json({ error: error?.message || 'Unable to submit KYC document.' }); return; }
    res.json({ profile: data });
  });

  app.post('/api/auth/sync-profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.profile) {
      res.status(403).json({ error: 'Investor profile unavailable.' });
      return;
    }

    let resolvedProfile = req.profile;

    // If no admin exists yet in public.profiles and service role is available, bootstrap this first user as admin
    if (neonAdminDb && resolvedProfile.role !== 'admin') {
      const { count } = await neonAdminDb
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'admin');
      if ((count ?? 0) === 0) {
        const { data: promoted } = await neonAdminDb
          .from('profiles')
          .update({
            role: 'admin',
            is_verified: true,
            kyc_status: 'verified',
            updated_at: new Date().toISOString(),
          })
          .eq('id', resolvedProfile.id)
          .select('*')
          .single();
        if (promoted) {
          resolvedProfile = promoted as ProfileRow;
        }
      }
    }

    res.json({ profile: resolvedProfile });
  });

  app.get('/api/assets', async (_req: Request, res: Response) => {
    const reader = neonAdminDb;
    if (!reader) {
      res.json({ assets: INITIAL_ASSETS, source: 'local_fixtures' });
      return;
    }

    try {
      await ensureAssetsSeeded();
      const { data, error } = await reader
        .from('assets')
        .select('*')
        .order('id', { ascending: true });

      if (error || !data || data.length === 0) {
        res.json({ assets: INITIAL_ASSETS, source: 'fallback_fixtures' });
        return;
      }

      res.json({
        assets: data.map((row: Record<string, unknown>) => mapDbRowToAsset(row)),
        source: 'neon',
      });
    } catch {
      res.json({ assets: INITIAL_ASSETS, source: 'fallback_fixtures' });
    }
  });

  // --------------------------------------------------------------------------
  // AUTHENTICATED INVESTOR SUPPORT / ADVISORY INQUIRIES
  // --------------------------------------------------------------------------
  app.post('/api/support/advisory', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (message.length < 5 || message.length > 2500) {
      res.status(400).json({ error: 'Please provide an inquiry between 5 and 2500 characters.' });
      return;
    }

    const { data, error } = await req.db
      .from('advisory_inquiries')
      .insert({
        user_id: req.profile.id,
        message,
        status: 'open',
      })
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    if (req.isServiceRole && neonAdminDb) {
      await neonAdminDb.from('audit_logs').insert({
        actor_user_id: req.profile.id,
        actor_email: req.profile.email,
        action: 'ADVISORY_INQUIRY',
        details: `Submitted private wealth advisory request (${message.slice(0, 80)}).`,
      });
    }

    res.json({ inquiry: data });
  });

  // --------------------------------------------------------------------------
  // PRIVILEGED ADMIN GOVERNANCE ROUTES (Service Role + Strict Admin Verification)
  // --------------------------------------------------------------------------
  const parseValidIsoDate = (value: unknown): string | null => {
    if (typeof value !== 'string' || !value.trim()) return null;
    const d = new Date(value.trim());
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  };

  app.get('/api/admin/data', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const db = req.db || neonAdminDb;
    if (!db) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    if (req.isServiceRole) {
      await ensureAssetsSeeded();
    }

    const [profilesRes, assetsRes, txRes, ancRes, auditRes, holdingsRes, contractsRes] = await Promise.all([
      db.from('profiles').select('*').order('created_at', { ascending: false }),
      db.from('assets').select('*').order('id', { ascending: true }),
      db.from('transactions').select('*').order('created_at', { ascending: false }).limit(300),
      db.from('announcements').select('*').order('created_at', { ascending: false }),
      db.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(150),
      db.from('portfolio_holdings').select('*').order('last_updated', { ascending: false }),
      db.from('managed_contracts').select('*').order('start_date', { ascending: false }),
    ]);

    if (
      profilesRes.error ||
      assetsRes.error ||
      txRes.error ||
      ancRes.error ||
      auditRes.error ||
      holdingsRes.error ||
      contractsRes.error
    ) {
      res.status(500).json({
        error:
          profilesRes.error?.message ||
          assetsRes.error?.message ||
          txRes.error?.message ||
          ancRes.error?.message ||
          auditRes.error?.message ||
          holdingsRes.error?.message ||
          contractsRes.error?.message ||
          'Failed to load governance ledger.',
      });
      return;
    }

    const rawAssets = assetsRes.data || [];
    res.json({
      profiles: profilesRes.data || [],
      assets:
        rawAssets.length > 0
          ? rawAssets.map((row: Record<string, unknown>) => mapDbRowToAsset(row))
          : INITIAL_ASSETS,
      transactions: txRes.data || [],
      announcements: ancRes.data || [],
      auditLogs: auditRes.data || [],
      holdings: holdingsRes.data || [],
      managedContracts: contractsRes.data || [],
      serviceRoleConfigured: Boolean(req.isServiceRole),
    });
  });

  app.get('/api/admin/users/:userId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const db = req.db || neonAdminDb;
    if (!db) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const userId = String(req.params.userId || '').trim();
    if (!userId) {
      res.status(400).json({ error: 'Target userId is required.' });
      return;
    }

    const [profileRes, holdingsRes, txRes, contractsRes, notifRes] = await Promise.all([
      db.from('profiles').select('*').eq('id', userId).single(),
      db.from('portfolio_holdings').select('*').eq('user_id', userId).order('current_value', { ascending: false }),
      db.from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      db.from('managed_contracts').select('*').eq('user_id', userId).order('start_date', { ascending: false }),
      db.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    if (profileRes.error || !profileRes.data) {
      res.status(404).json({ error: profileRes.error?.message || 'Investor account not found.' });
      return;
    }

    res.json({
      profile: profileRes.data,
      holdings: holdingsRes.data || [],
      transactions: txRes.data || [],
      managedContracts: contractsRes.data || [],
      notifications: notifRes.data || [],
    });
  });

  app.patch('/api/admin/users/:userId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const userId = String(req.params.userId || '').trim();
    if (!userId) {
      res.status(400).json({ error: 'Target userId is required.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      updatePayload.full_name = body.fullName.trim();
    }
    if (body.avatar === null || typeof body.avatar === 'string') {
      updatePayload.avatar = typeof body.avatar === 'string' ? body.avatar.trim() || null : null;
    }
    if (typeof body.email === 'string') {
      const email = body.email.trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'A valid login email is required.' });
        return;
      }
      updatePayload.email = email;
    }
    if (typeof body.phone === 'string') {
      updatePayload.phone = body.phone.trim();
    }
    if (typeof body.country === 'string' && body.country.trim()) {
      updatePayload.country = body.country.trim();
    }
    if (body.role === 'user' || body.role === 'admin') {
      updatePayload.role = body.role;
    }
    if (typeof body.isVerified === 'boolean') {
      updatePayload.is_verified = body.isVerified;
    }
    if (
      body.kycStatus === 'unsubmitted' ||
      body.kycStatus === 'pending' ||
      body.kycStatus === 'verified' ||
      body.kycStatus === 'rejected'
    ) {
      updatePayload.kyc_status = body.kycStatus;
    }
    if (body.kycDocumentType === null || typeof body.kycDocumentType === 'string') {
      updatePayload.kyc_document_type = typeof body.kycDocumentType === 'string' ? body.kycDocumentType.trim() || null : null;
    }
    if (body.kycSubmittedAt === null) {
      updatePayload.kyc_submitted_at = null;
    } else if (body.kycSubmittedAt !== undefined) {
      const parsedDate = parseValidIsoDate(body.kycSubmittedAt);
      if (!parsedDate) {
        res.status(400).json({ error: 'Invalid KYC submission date.' });
        return;
      }
      updatePayload.kyc_submitted_at = parsedDate;
    }
    if (typeof body.twoFactorEnabled === 'boolean') {
      updatePayload.two_factor_enabled = body.twoFactorEnabled;
    }
    if (body.referralCode === null || typeof body.referralCode === 'string') {
      updatePayload.referral_code = typeof body.referralCode === 'string' ? body.referralCode.trim() || null : null;
    }
    if (body.availableCash !== undefined) {
      const cash = Number(body.availableCash);
      if (!Number.isFinite(cash) || cash < 0) {
        res.status(400).json({ error: 'Available cash must be a non-negative number.' });
        return;
      }
      updatePayload.available_cash = Number(cash.toFixed(2));
    }
    if (body.createdAt !== undefined) {
      const parsedDate = parseValidIsoDate(body.createdAt);
      if (!parsedDate) {
        res.status(400).json({ error: 'Invalid account creation date.' });
        return;
      }
      updatePayload.created_at = parsedDate;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcProfile, error: rpcErr } = await req.db.rpc('admin_update_profile', {
        p_target_user_id: userId,
        p_full_name: (updatePayload.full_name as string | undefined) ?? null,
        p_phone: (updatePayload.phone as string | undefined) ?? null,
        p_country: (updatePayload.country as string | undefined) ?? null,
        p_role: (updatePayload.role as string | undefined) ?? null,
        p_is_verified: (updatePayload.is_verified as boolean | undefined) ?? null,
        p_kyc_status: (updatePayload.kyc_status as string | undefined) ?? null,
        p_kyc_document_type: (updatePayload.kyc_document_type as string | null | undefined) ?? null,
        p_two_factor_enabled: (updatePayload.two_factor_enabled as boolean | undefined) ?? null,
        p_referral_code: (updatePayload.referral_code as string | null | undefined) ?? null,
        p_available_cash: (updatePayload.available_cash as number | undefined) ?? null,
        p_created_at: (updatePayload.created_at as string | undefined) ?? null,
      });

      if (rpcErr || !rpcProfile) {
        res.status(503).json({
          error:
            rpcErr?.message ||
            'Set Neon administrator database operation failed.',
        });
        return;
      }
      res.json({ profile: rpcProfile });
      return;
    }

    const authUserUpdate: Record<string, unknown> = {};
    if (typeof updatePayload.email === 'string') {
      const { data: matchingProfile, error: emailLookupError } = await neonAdminDb
        .from('profiles')
        .select('id')
        .eq('email', updatePayload.email)
        .maybeSingle();
      if (emailLookupError) {
        res.status(500).json({ error: 'Unable to validate the new login email.' });
        return;
      }
      if (matchingProfile && matchingProfile.id !== userId) {
        res.status(409).json({ error: 'That email address is already used by another account.' });
        return;
      }
      authUserUpdate.email = updatePayload.email;
      if (typeof body.isVerified !== 'boolean') updatePayload.is_verified = false;
    }
    if (typeof body.isVerified === 'boolean' || typeof updatePayload.email === 'string') {
      authUserUpdate.emailVerified = updatePayload.is_verified === true;
    }
    if (typeof updatePayload.role === 'string') authUserUpdate.role = updatePayload.role;

    if (Object.keys(authUserUpdate).length > 0) {
      const authUpdate = await auth.api.adminUpdateUser({
        body: { userId, data: authUserUpdate },
        headers: fromNodeHeaders(req.headers),
      }).catch((error) => ({ error } as any));
      if (authUpdate.error) {
        res.status(400).json({ error: authUpdate.error.message || 'Unable to update authentication account.' });
        return;
      }
    }

    const { data: updated, error } = await neonAdminDb
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select()
      .single();

    if (error || !updated) {
      res.status(404).json({ error: error?.message || 'Unable to update investor profile.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_USER_ACCOUNT_EDIT',
      details: `Updated account parameters for ${updated.email} (Balance: $${Number(updated.available_cash).toLocaleString()}, Role: ${updated.role}, KYC: ${updated.kyc_status})`,
    });

    res.json({ profile: updated });
  });

  app.post('/api/admin/users', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!neonAdminDb || !req.profile) {
      res.status(503).json({
        error:
          'Unable to provision a Neon-backed account. Investors can also register through Sign Up.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const country = typeof body.country === 'string' && body.country.trim() ? body.country.trim() : 'United Kingdom';
    const role: 'user' | 'admin' = body.role === 'admin' ? 'admin' : 'user';
    const availableCash = Number(body.availableCash ?? 0);
    const seedDemo = Boolean(body.seedDemoPortfolio);

    if (!fullName || !email || !email.includes('@') || password.length < 8) {
      res.status(400).json({ error: 'Full name, valid email, and password (min 8 chars) are required.' });
      return;
    }
    if (!Number.isFinite(availableCash) || availableCash < 0) {
      res.status(400).json({ error: 'Available cash must be a non-negative number.' });
      return;
    }

    const created = await auth.api.createUser({ body: { email, password, name: fullName, role, data: { phone, country } }, headers: fromNodeHeaders(req.headers) }).catch((error) => ({ error } as any));
    if (created.error || !created.user) {
      res.status(400).json({ error: created.error?.message || 'Unable to create investor account.' });
      return;
    }

    const { data: profile, error: profErr } = await neonAdminDb
      .from('profiles')
      .upsert(
        {
          id: created.user.id,
          full_name: fullName,
          email,
          phone,
          country,
          role,
          is_verified: true,
          kyc_status: 'verified',
          available_cash: Number(availableCash.toFixed(2)),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (profErr || !profile) {
      res.status(500).json({ error: profErr?.message || 'Created auth user, but failed to save profile.' });
      return;
    }

    if (seedDemo) {
      await seedDemoPortfolioForUser(created.user.id);
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_USER_CREATED',
      details: `Provisioned ${role.toUpperCase()} account ${email} ($${availableCash.toLocaleString()}${
        seedDemo ? ', seeded demo portfolio' : ''
      }).`,
    });

    res.json({ profile });
  });

  app.post('/api/admin/users/:userId/password', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!neonAdminDb || !req.profile) {
      res.status(503).json({
        error: 'Unable to reset this Neon-backed account password.',
      });
      return;
    }

    const userId = String(req.params.userId || '').trim();
    const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!userId || newPassword.length < 8) {
      res.status(400).json({ error: 'Valid userId and password (minimum 8 characters) are required.' });
      return;
    }

    const changed = await auth.api.setUserPassword({ body: { userId, newPassword }, headers: fromNodeHeaders(req.headers) }).catch((error) => ({ error } as any));
    if (changed.error) {
      res.status(400).json({ error: changed.error.message || 'Unable to update user password.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_PASSWORD_RESET',
      details: `Updated login credentials for investor account ${userId}`,
    });

    res.json({ ok: true });
  });

  app.delete('/api/admin/users/:userId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!neonAdminDb || !req.profile) {
      res.status(503).json({
        error: 'Unable to delete this Neon-backed account.',
      });
      return;
    }

    const userId = String(req.params.userId || '').trim();
    if (!userId) {
      res.status(400).json({ error: 'Target userId is required.' });
      return;
    }
    if (userId === req.profile.id) {
      res.status(400).json({ error: 'Administrators cannot delete their own currently signed-in account.' });
      return;
    }

    const removed = await auth.api.removeUser({ body: { userId }, headers: fromNodeHeaders(req.headers) }).catch((error) => ({ error } as any));
    if (removed.error) {
      res.status(400).json({ error: removed.error.message || 'Unable to delete investor account.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_USER_DELETED',
      details: `Deleted investor account ${userId}`,
    });

    res.json({ ok: true });
  });

  app.post('/api/admin/kyc', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const targetUserId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    const allowedStatuses = new Set(['unsubmitted', 'pending', 'verified', 'rejected']);

    if (!targetUserId || !allowedStatuses.has(status)) {
      res.status(400).json({ error: 'Valid userId and KYC status are required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcProfile, error: rpcErr } = await req.db.rpc('admin_update_kyc', {
        p_target_user_id: targetUserId,
        p_status: status,
      });
      if (rpcErr || !rpcProfile) {
        res.status(503).json({ error: rpcErr?.message || 'Failed to update KYC decision.' });
        return;
      }
      res.json({ profile: rpcProfile });
      return;
    }

    const { data: updated, error } = await neonAdminDb
      .from('profiles')
      .update({ kyc_status: status, updated_at: new Date().toISOString() })
      .eq('id', targetUserId)
      .select()
      .single();

    if (error || !updated) {
      res.status(404).json({ error: error?.message || 'Target investor profile not found.' });
      return;
    }

    await neonAdminDb.from('notifications').insert({
      user_id: targetUserId,
      title: 'KYC Compliance Decision',
      message: `Your investor KYC verification status has been updated to: ${status.toUpperCase()}.`,
      type: 'kyc',
    });

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'KYC_STATUS_DECISION',
      details: `User ${updated.email} KYC status updated to: ${status.toUpperCase()}`,
    });

    res.json({ profile: updated });
  });

  app.post('/api/admin/assets/revalue', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const assetId = typeof req.body?.assetId === 'string' ? req.body.assetId.trim() : '';
    const newPrice = Number(req.body?.newPrice);

    if (!assetId || !Number.isFinite(newPrice) || newPrice <= 0) {
      res.status(400).json({ error: 'Valid assetId and positive newPrice are required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcAsset, error: rpcErr } = await req.db.rpc('admin_revalue_asset', {
        p_asset_id: assetId,
        p_new_price: newPrice,
      });
      if (rpcErr || !rpcAsset) {
        res.status(503).json({ error: rpcErr?.message || 'Failed to revalue asset.' });
        return;
      }
      res.json({ asset: mapDbRowToAsset(rpcAsset as Record<string, unknown>) });
      return;
    }

    await ensureAssetsSeeded();

    const { data: existing, error: fetchErr } = await neonAdminDb
      .from('assets')
      .select('*')
      .eq('id', assetId)
      .single();

    if (fetchErr || !existing) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }

    const oldPrice = Number(existing.price);
    const change = newPrice - oldPrice;
    const changePercent = oldPrice > 0 ? (change / oldPrice) * 100 : 0;
    const existingHistory = Array.isArray(existing.historical_data) ? existing.historical_data : [];
    const updatedHistory = [...existingHistory, { date: 'Updated', price: newPrice }];

    const { data: updatedAsset, error: updErr } = await neonAdminDb
      .from('assets')
      .update({
        price: newPrice,
        change_24h: change,
        change_24h_percent: changePercent,
        historical_data: updatedHistory,
        updated_at: new Date().toISOString(),
      })
      .eq('id', assetId)
      .select()
      .single();

    if (updErr || !updatedAsset) {
      res.status(500).json({ error: updErr?.message || 'Failed to update asset price.' });
      return;
    }

    // Revalue matching investor holdings
    const { data: holdings } = await neonAdminDb
      .from('portfolio_holdings')
      .select('*')
      .eq('asset_id', assetId);

    if (holdings && holdings.length > 0) {
      for (const h of holdings) {
        const units = Number(h.units);
        const totalInvested = Number(h.total_invested);
        const currentValue = Number((units * newPrice).toFixed(2));
        const pnl = Number((currentValue - totalInvested).toFixed(2));
        const pnlPercent = totalInvested > 0 ? Number(((pnl / totalInvested) * 100).toFixed(4)) : 0;

        await neonAdminDb
          .from('portfolio_holdings')
          .update({
            current_price: newPrice,
            current_value: currentValue,
            unrealized_pnl: pnl,
            unrealized_pnl_percent: pnlPercent,
            last_updated: new Date().toISOString(),
          })
          .eq('id', h.id);
      }
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ASSET_PRICE_UPDATE',
      details: `Asset ${existing.symbol} revalued from $${oldPrice} to $${newPrice}`,
    });

    res.json({ asset: mapDbRowToAsset(updatedAsset as Record<string, unknown>) });
  });

  app.post('/api/admin/transactions/status', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const txId = typeof req.body?.txId === 'string' ? req.body.txId.trim() : '';
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';

    if (!txId || (status !== 'completed' && status !== 'rejected')) {
      res.status(400).json({ error: 'Valid txId and status (completed/rejected) required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcTx, error: rpcErr } = await req.db.rpc('admin_authorize_transaction', {
        p_tx_id: txId,
        p_decision: status,
      });
      if (rpcErr || !rpcTx) {
        res.status(400).json({ error: rpcErr?.message || 'Unable to authorize transaction.' });
        return;
      }
      res.json({ transaction: rpcTx });
      return;
    }

    const { data: existingTx, error: fetchTxErr } = await neonAdminDb
      .from('transactions')
      .select('*')
      .eq('id', txId)
      .single();

    if (fetchTxErr || !existingTx) {
      res.status(404).json({ error: fetchTxErr?.message || 'Transaction not found.' });
      return;
    }

    if (existingTx.status !== 'pending') {
      res.status(409).json({ error: `Transaction has already been processed (${existingTx.status}).` });
      return;
    }

    const txAmount = Number(existingTx.amount || 0);
    const { data: ownerProfile, error: ownerErr } = await neonAdminDb
      .from('profiles')
      .select('*')
      .eq('id', existingTx.user_id)
      .single();

    if (ownerErr || !ownerProfile) {
      res.status(404).json({ error: ownerErr?.message || 'Investor profile not found.' });
      return;
    }

    const isCredit = existingTx.type === 'deposit' || existingTx.type === 'dividend' || existingTx.type === 'investment_sell';
    const currentCash = Number(ownerProfile.available_cash || 0);

    if (status === 'completed' && !isCredit && currentCash < txAmount) {
      res.status(400).json({
        error: `Insufficient investor cash balance ($${currentCash.toLocaleString()}) to authorize $${txAmount.toLocaleString()} ${existingTx.type}.`,
      });
      return;
    }

    const existingNotes = typeof existingTx.notes === 'string' && existingTx.notes.trim() ? existingTx.notes.trim() : '';
    const settledNote =
      status === 'completed'
        ? `${existingNotes || 'Settlement request'} — Authorized & granted by administrator.`
        : `${existingNotes || 'Settlement request'} — Declined by administrator.`;

    // Atomic conditional update ensures only one concurrent approval can ever transition 'pending'
    const { data: updatedTx, error: updTxErr } = await neonAdminDb
      .from('transactions')
      .update({ status, notes: settledNote })
      .eq('id', txId)
      .eq('status', 'pending')
      .select()
      .single();

    if (updTxErr || !updatedTx) {
      res.status(409).json({ error: updTxErr?.message || 'Transaction status already changed concurrently.' });
      return;
    }

    let updatedProfile = ownerProfile;
    if (status === 'completed') {
      const nextCash = Number((isCredit ? currentCash + txAmount : currentCash - txAmount).toFixed(2));
      const { data: profData, error: profErr } = await neonAdminDb
        .from('profiles')
        .update({ available_cash: nextCash, updated_at: new Date().toISOString() })
        .eq('id', ownerProfile.id)
        .select('*')
        .single();
      if (profErr || !profData) {
        res.status(500).json({ error: profErr?.message || 'Transaction approved, but failed to update investor cash balance.' });
        return;
      }
      updatedProfile = profData;
    }

    await neonAdminDb.from('notifications').insert({
      user_id: ownerProfile.id,
      title:
        status === 'completed'
          ? existingTx.type === 'withdrawal'
            ? 'Withdrawal Authorized & Dispatched'
            : 'Funds Authorized & Credited'
          : 'Settlement Request Declined',
      message:
        status === 'completed'
          ? `Your ${String(existingTx.type).replace('_', ' ')} of $${txAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${existingTx.reference_code}) has been authorized and settled.`
          : `Your ${String(existingTx.type).replace('_', ' ')} request of $${txAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${existingTx.reference_code}) was declined by treasury compliance.`,
      type: 'transaction',
    });

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: status === 'completed' ? 'ADMIN_TX_AUTHORIZED' : 'ADMIN_TX_REJECTED',
      details: `${status === 'completed' ? 'Authorized & granted' : 'Declined'} ${existingTx.type} ${existingTx.reference_code} ($${txAmount.toLocaleString()}) for ${ownerProfile.email}`,
    });

    res.json({ transaction: updatedTx, profile: updatedProfile });
  });

  app.post('/api/admin/transactions', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const type = typeof body.type === 'string' ? body.type.trim() : '';
    const assetName = typeof body.assetName === 'string' ? body.assetName.trim() : '';
    const amount = Number(body.amount);
    const status = typeof body.status === 'string' ? body.status.trim() : 'completed';
    const paymentMethod = typeof body.paymentMethod === 'string' && body.paymentMethod.trim()
      ? body.paymentMethod.trim()
      : 'Institutional Admin Ledger';
    const referenceCode = typeof body.referenceCode === 'string' && body.referenceCode.trim()
      ? body.referenceCode.trim()
      : `ADM-${Date.now().toString().slice(-6)}`;

    const allowedTypes = new Set(['deposit', 'withdrawal', 'investment_buy', 'investment_sell', 'dividend']);
    const allowedStatuses = new Set(['completed', 'pending', 'rejected']);

    if (!userId || !allowedTypes.has(type) || !assetName || !Number.isFinite(amount) || amount <= 0 || !allowedStatuses.has(status)) {
      res.status(400).json({ error: 'Valid userId, transaction type, assetName, positive amount, and status are required.' });
      return;
    }

    const units = body.units !== undefined && body.units !== null && body.units !== '' ? Number(body.units) : null;
    const pricePerUnit =
      body.pricePerUnit !== undefined && body.pricePerUnit !== null && body.pricePerUnit !== ''
        ? Number(body.pricePerUnit)
        : null;
    const createdAt = parseValidIsoDate(body.timestamp) || new Date().toISOString();

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcTx, error: rpcErr } = await req.db.rpc('admin_create_transaction', {
        p_target_user_id: userId,
        p_type: type,
        p_asset_symbol: typeof body.assetSymbol === 'string' && body.assetSymbol.trim() ? body.assetSymbol.trim() : null,
        p_asset_name: assetName,
        p_category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : null,
        p_amount: Number(amount.toFixed(2)),
        p_units: units !== null && Number.isFinite(units) ? units : null,
        p_price_per_unit: pricePerUnit !== null && Number.isFinite(pricePerUnit) ? pricePerUnit : null,
        p_status: status,
        p_payment_method: paymentMethod,
        p_reference_code: referenceCode,
        p_notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null,
        p_created_at: createdAt,
        p_apply_to_balance: body.applyToBalance === true,
      });
      if (rpcErr || !rpcTx) {
        res.status(503).json({
          error:
            rpcErr?.message ||
            'Neon administrator database operation failed.',
        });
        return;
      }
      res.json({ transaction: rpcTx });
      return;
    }

    const { data: txData, error } = await neonAdminDb
      .from('transactions')
      .insert({
        user_id: userId,
        type,
        asset_symbol: typeof body.assetSymbol === 'string' && body.assetSymbol.trim() ? body.assetSymbol.trim() : null,
        asset_name: assetName,
        category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : null,
        amount: Number(amount.toFixed(2)),
        units: units !== null && Number.isFinite(units) ? units : null,
        price_per_unit: pricePerUnit !== null && Number.isFinite(pricePerUnit) ? pricePerUnit : null,
        status,
        payment_method: paymentMethod,
        reference_code: referenceCode,
        notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null,
        created_at: createdAt,
      })
      .select()
      .single();

    if (error || !txData) {
      res.status(500).json({ error: error?.message || 'Failed to create ledger transaction.' });
      return;
    }

    if (body.applyToBalance === true && status === 'completed') {
      const { data: targetProfile } = await neonAdminDb
        .from('profiles')
        .select('available_cash')
        .eq('id', userId)
        .single();
      if (targetProfile) {
        const currentCash = Number(targetProfile.available_cash || 0);
        const delta = type === 'deposit' || type === 'dividend' || type === 'investment_sell' ? amount : -amount;
        const nextCash = Math.max(0, Number((currentCash + delta).toFixed(2)));
        await neonAdminDb
          .from('profiles')
          .update({ available_cash: nextCash, updated_at: new Date().toISOString() })
          .eq('id', userId);
      }
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_TX_CREATED',
      details: `Created ${type} (${referenceCode}) of $${amount.toFixed(2)} for user ${userId}`,
    });

    res.json({ transaction: txData });
  });

  app.patch('/api/admin/transactions/:txId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const txId = String(req.params.txId || '').trim();
    if (!txId) {
      res.status(400).json({ error: 'Transaction ID is required.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const updatePayload: Record<string, unknown> = {};
    const allowedTypes = new Set(['deposit', 'withdrawal', 'investment_buy', 'investment_sell', 'dividend']);
    const allowedStatuses = new Set(['completed', 'pending', 'rejected']);

    if (typeof body.type === 'string' && allowedTypes.has(body.type)) {
      updatePayload.type = body.type;
    }
    if (body.assetSymbol === null || typeof body.assetSymbol === 'string') {
      updatePayload.asset_symbol = typeof body.assetSymbol === 'string' ? body.assetSymbol.trim() || null : null;
    }
    if (typeof body.assetName === 'string' && body.assetName.trim()) {
      updatePayload.asset_name = body.assetName.trim();
    }
    if (body.category === null || typeof body.category === 'string') {
      updatePayload.category = typeof body.category === 'string' ? body.category.trim() || null : null;
    }
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        res.status(400).json({ error: 'Amount must be a positive number.' });
        return;
      }
      updatePayload.amount = Number(amount.toFixed(2));
    }
    if (body.units !== undefined) {
      updatePayload.units = body.units === null || body.units === '' ? null : Number(body.units);
    }
    if (body.pricePerUnit !== undefined) {
      updatePayload.price_per_unit =
        body.pricePerUnit === null || body.pricePerUnit === '' ? null : Number(body.pricePerUnit);
    }
    if (typeof body.status === 'string' && allowedStatuses.has(body.status)) {
      updatePayload.status = body.status;
    }
    if (typeof body.paymentMethod === 'string' && body.paymentMethod.trim()) {
      updatePayload.payment_method = body.paymentMethod.trim();
    }
    if (typeof body.referenceCode === 'string' && body.referenceCode.trim()) {
      updatePayload.reference_code = body.referenceCode.trim();
    }
    if (body.notes === null || typeof body.notes === 'string') {
      updatePayload.notes = typeof body.notes === 'string' ? body.notes.trim() || null : null;
    }
    if (body.timestamp !== undefined) {
      const parsedDate = parseValidIsoDate(body.timestamp);
      if (!parsedDate) {
        res.status(400).json({ error: 'Invalid transaction timestamp.' });
        return;
      }
      updatePayload.created_at = parsedDate;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcTx, error: rpcErr } = await req.db.rpc('admin_update_transaction', {
        p_tx_id: txId,
        p_type: (updatePayload.type as string | undefined) ?? null,
        p_asset_symbol: (updatePayload.asset_symbol as string | null | undefined) ?? null,
        p_asset_name: (updatePayload.asset_name as string | undefined) ?? null,
        p_category: (updatePayload.category as string | null | undefined) ?? null,
        p_amount: (updatePayload.amount as number | undefined) ?? null,
        p_units: (updatePayload.units as number | null | undefined) ?? null,
        p_price_per_unit: (updatePayload.price_per_unit as number | null | undefined) ?? null,
        p_status: (updatePayload.status as string | undefined) ?? null,
        p_payment_method: (updatePayload.payment_method as string | undefined) ?? null,
        p_reference_code: (updatePayload.reference_code as string | undefined) ?? null,
        p_notes: (updatePayload.notes as string | null | undefined) ?? null,
        p_created_at: (updatePayload.created_at as string | undefined) ?? null,
      });
      if (rpcErr || !rpcTx) {
        res.status(503).json({ error: rpcErr?.message || 'Unable to update transaction.' });
        return;
      }
      res.json({ transaction: rpcTx });
      return;
    }

    const { data, error } = await neonAdminDb
      .from('transactions')
      .update(updatePayload)
      .eq('id', txId)
      .select()
      .single();

    if (error || !data) {
      res.status(404).json({ error: error?.message || 'Transaction not found.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_TX_EDITED',
      details: `Modified transaction ${data.reference_code} (${txId}) — $${Number(data.amount).toLocaleString()} [${data.status}]`,
    });

    res.json({ transaction: data });
  });

  app.delete('/api/admin/transactions/:txId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const txId = String(req.params.txId || '').trim();
    if (!txId) {
      res.status(400).json({ error: 'Transaction ID is required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { error: rpcErr } = await req.db.rpc('admin_delete_transaction', { p_tx_id: txId });
      if (rpcErr) {
        res.status(503).json({ error: rpcErr.message });
        return;
      }
      res.json({ ok: true });
      return;
    }

    const { error } = await neonAdminDb.from('transactions').delete().eq('id', txId);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_TX_DELETED',
      details: `Removed ledger transaction ${txId}`,
    });

    res.json({ ok: true });
  });

  app.post('/api/admin/holdings', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    if (req.isServiceRole) {
      await ensureAssetsSeeded();
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const assetId = typeof body.assetId === 'string' ? body.assetId.trim() : '';
    const units = Number(body.units);
    const avgBuyPrice = Number(body.avgBuyPrice);

    if (!userId || !assetId || !Number.isFinite(units) || units < 0 || !Number.isFinite(avgBuyPrice) || avgBuyPrice <= 0) {
      res.status(400).json({ error: 'Valid userId, assetId, units, and avgBuyPrice are required.' });
      return;
    }

    const { data: assetRow } = await req.db
      .from('assets')
      .select('*')
      .eq('id', assetId)
      .maybeSingle();

    const fallbackAsset = INITIAL_ASSETS.find((a) => a.id === assetId);
    const resolvedAsset = assetRow || (fallbackAsset ? mapAssetToDbRow(fallbackAsset) : null);

    if (!resolvedAsset) {
      res.status(404).json({ error: 'Referenced asset not found.' });
      return;
    }

    const totalInvested =
      body.totalInvested !== undefined && Number.isFinite(Number(body.totalInvested))
        ? Number(Number(body.totalInvested).toFixed(2))
        : Number((units * avgBuyPrice).toFixed(2));

    let currentPrice =
      body.currentPrice !== undefined && Number.isFinite(Number(body.currentPrice)) && Number(body.currentPrice) > 0
        ? Number(body.currentPrice)
        : Number(resolvedAsset.price);
    let currentValue =
      body.currentValue !== undefined && Number.isFinite(Number(body.currentValue))
        ? Number(Number(body.currentValue).toFixed(2))
        : Number((units * currentPrice).toFixed(2));

    if (body.currentValue === undefined && body.unrealizedPnLPercent !== undefined && Number.isFinite(Number(body.unrealizedPnLPercent))) {
      const targetPct = Number(body.unrealizedPnLPercent);
      const targetPnl = Number((totalInvested * (targetPct / 100)).toFixed(2));
      currentValue = Math.max(0, Number((totalInvested + targetPnl).toFixed(2)));
      if (units > 0) currentPrice = Number((currentValue / units).toFixed(4));
    } else if (body.currentValue === undefined && body.unrealizedPnL !== undefined && Number.isFinite(Number(body.unrealizedPnL))) {
      const targetPnl = Number(body.unrealizedPnL);
      currentValue = Math.max(0, Number((totalInvested + targetPnl).toFixed(2)));
      if (units > 0) currentPrice = Number((currentValue / units).toFixed(4));
    }

    const unrealizedPnl = Number((currentValue - totalInvested).toFixed(2));
    const unrealizedPnlPercent = totalInvested > 0 ? Number(((unrealizedPnl / totalInvested) * 100).toFixed(4)) : 0;
    const lastUpdated = parseValidIsoDate(body.lastUpdated) || new Date().toISOString();

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcHolding, error: rpcErr } = await req.db.rpc('admin_upsert_holding', {
        p_target_user_id: userId,
        p_asset_id: assetId,
        p_units: units,
        p_avg_buy_price: avgBuyPrice,
        p_current_price: currentPrice,
        p_total_invested: totalInvested,
        p_current_value: currentValue,
        p_last_updated: lastUpdated,
      });
      if (rpcErr || !rpcHolding) {
        const msg = rpcErr?.message || 'Unable to save portfolio holding.';
        res.status(503).json({
          error: msg.includes('Asset not found')
            ? 'Asset catalog table in Neon is not seeded yet. Set NEON_SERVICE_ROLE_KEY in server secrets so the asset catalog auto-seeds.'
            : msg,
        });
        return;
      }
      res.json({ holding: rpcHolding });
      return;
    }

    const { data: holding, error } = await neonAdminDb
      .from('portfolio_holdings')
      .upsert(
        {
          user_id: userId,
          asset_id: resolvedAsset.id,
          asset_symbol: resolvedAsset.symbol,
          asset_name: resolvedAsset.name,
          category: resolvedAsset.category,
          units,
          avg_buy_price: avgBuyPrice,
          current_price: currentPrice,
          total_invested: totalInvested,
          current_value: currentValue,
          unrealized_pnl: unrealizedPnl,
          unrealized_pnl_percent: unrealizedPnlPercent,
          last_updated: lastUpdated,
        },
        { onConflict: 'user_id,asset_id' }
      )
      .select()
      .single();

    if (error || !holding) {
      res.status(500).json({ error: error?.message || 'Unable to save portfolio holding.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_HOLDING_UPSERT',
      details: `Set ${resolvedAsset.symbol} holding (${units} units, $${currentValue.toLocaleString()}, ROI: ${unrealizedPnlPercent.toFixed(2)}%) for user ${userId}`,
    });

    res.json({ holding });
  });

  app.patch('/api/admin/holdings/:holdingId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const holdingId = String(req.params.holdingId || '').trim();
    if (!holdingId) {
      res.status(400).json({ error: 'Holding ID is required.' });
      return;
    }

    const { data: existing, error: fetchErr } = await req.db
      .from('portfolio_holdings')
      .select('*')
      .eq('id', holdingId)
      .single();

    if (fetchErr || !existing) {
      res.status(404).json({ error: 'Holding record not found.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const units = body.units !== undefined ? Number(body.units) : Number(existing.units);
    const avgBuyPrice = body.avgBuyPrice !== undefined ? Number(body.avgBuyPrice) : Number(existing.avg_buy_price);
    let currentPrice = body.currentPrice !== undefined ? Number(body.currentPrice) : Number(existing.current_price);
    const totalInvested =
      body.totalInvested !== undefined
        ? Number(Number(body.totalInvested).toFixed(2))
        : Number((units * avgBuyPrice).toFixed(2));
    let currentValue =
      body.currentValue !== undefined
        ? Number(Number(body.currentValue).toFixed(2))
        : Number((units * currentPrice).toFixed(2));

    if (body.currentValue === undefined && body.unrealizedPnLPercent !== undefined && Number.isFinite(Number(body.unrealizedPnLPercent))) {
      const targetPct = Number(body.unrealizedPnLPercent);
      const targetPnl = Number((totalInvested * (targetPct / 100)).toFixed(2));
      currentValue = Math.max(0, Number((totalInvested + targetPnl).toFixed(2)));
      if (units > 0) currentPrice = Number((currentValue / units).toFixed(4));
    } else if (body.currentValue === undefined && body.unrealizedPnL !== undefined && Number.isFinite(Number(body.unrealizedPnL))) {
      const targetPnl = Number(body.unrealizedPnL);
      currentValue = Math.max(0, Number((totalInvested + targetPnl).toFixed(2)));
      if (units > 0) currentPrice = Number((currentValue / units).toFixed(4));
    }

    if (!Number.isFinite(units) || units < 0 || !Number.isFinite(avgBuyPrice) || avgBuyPrice <= 0 || !Number.isFinite(currentPrice) || currentPrice <= 0) {
      res.status(400).json({ error: 'Numeric holding values must be valid and non-negative.' });
      return;
    }

    const unrealizedPnl = Number((currentValue - totalInvested).toFixed(2));
    const unrealizedPnlPercent = totalInvested > 0 ? Number(((unrealizedPnl / totalInvested) * 100).toFixed(4)) : 0;
    const lastUpdated = parseValidIsoDate(body.lastUpdated) || new Date().toISOString();

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcHolding, error: rpcErr } = await req.db.rpc('admin_update_holding', {
        p_holding_id: holdingId,
        p_units: units,
        p_avg_buy_price: avgBuyPrice,
        p_current_price: currentPrice,
        p_total_invested: totalInvested,
        p_current_value: currentValue,
        p_last_updated: lastUpdated,
      });
      if (rpcErr || !rpcHolding) {
        res.status(503).json({ error: rpcErr?.message || 'Failed to update holding.' });
        return;
      }
      res.json({ holding: rpcHolding });
      return;
    }

    const { data: updated, error } = await neonAdminDb
      .from('portfolio_holdings')
      .update({
        units,
        avg_buy_price: avgBuyPrice,
        current_price: currentPrice,
        total_invested: totalInvested,
        current_value: currentValue,
        unrealized_pnl: unrealizedPnl,
        unrealized_pnl_percent: unrealizedPnlPercent,
        last_updated: lastUpdated,
      })
      .eq('id', holdingId)
      .select()
      .single();

    if (error || !updated) {
      res.status(500).json({ error: error?.message || 'Failed to update holding.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_HOLDING_EDIT',
      details: `Edited ${existing.asset_symbol} holding ${holdingId} (${units} units @ $${currentPrice}, ROI: ${unrealizedPnlPercent.toFixed(2)}%)`,
    });

    res.json({ holding: updated });
  });

  app.delete('/api/admin/holdings/:holdingId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const holdingId = String(req.params.holdingId || '').trim();
    if (!holdingId) {
      res.status(400).json({ error: 'Holding ID is required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { error: rpcErr } = await req.db.rpc('admin_delete_holding', { p_holding_id: holdingId });
      if (rpcErr) {
        res.status(503).json({ error: rpcErr.message });
        return;
      }
      res.json({ ok: true });
      return;
    }

    const { error } = await neonAdminDb.from('portfolio_holdings').delete().eq('id', holdingId);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_HOLDING_DELETE',
      details: `Deleted holding ${holdingId}`,
    });

    res.json({ ok: true });
  });

  app.post('/api/admin/contracts', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const accountPlanType = typeof body.accountPlanType === 'string' ? body.accountPlanType.trim() : 'personal';
    const tierName = typeof body.tierName === 'string' ? body.tierName.trim() : 'Tier 1';
    const planTitle = typeof body.planTitle === 'string' && body.planTitle.trim()
      ? body.planTitle.trim()
      : `${accountPlanType.toUpperCase()} — ${tierName}`;
    const principalAmount = Number(body.principalAmount);
    const dailyRatePercent = Number(body.dailyRatePercent);
    const durationDays = Math.round(Number(body.durationDays));

    const allowedPlans = new Set(['personal', 'joint', 'family', 'retirement']);
    if (
      !userId ||
      !allowedPlans.has(accountPlanType) ||
      !Number.isFinite(principalAmount) ||
      principalAmount <= 0 ||
      !Number.isFinite(dailyRatePercent) ||
      dailyRatePercent < 0 ||
      !Number.isFinite(durationDays) ||
      durationDays <= 0
    ) {
      res.status(400).json({ error: 'Valid contract plan, positive principal, rate, and duration are required.' });
      return;
    }

    const projectedProfit =
      body.projectedProfit !== undefined && Number.isFinite(Number(body.projectedProfit))
        ? Number(Number(body.projectedProfit).toFixed(2))
        : Number((principalAmount * (dailyRatePercent / 100) * durationDays).toFixed(2));
    const projectedFinalPayout =
      body.projectedFinalPayout !== undefined && Number.isFinite(Number(body.projectedFinalPayout))
        ? Number(Number(body.projectedFinalPayout).toFixed(2))
        : Number((principalAmount + projectedProfit).toFixed(2));
    const startDate = parseValidIsoDate(body.startDate) || new Date().toISOString();
    const maturityDate =
      parseValidIsoDate(body.maturityDate) ||
      new Date(new Date(startDate).getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();
    const status = body.status === 'matured' ? 'matured' : 'active';
    const referenceCode =
      typeof body.referenceCode === 'string' && body.referenceCode.trim()
        ? body.referenceCode.trim()
        : `IDX-${Date.now().toString().slice(-6)}-${accountPlanType.toUpperCase()}`;

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcContract, error: rpcErr } = await req.db.rpc('admin_create_contract', {
        p_target_user_id: userId,
        p_account_plan_type: accountPlanType,
        p_tier_name: tierName,
        p_plan_title: planTitle,
        p_principal_amount: Number(principalAmount.toFixed(2)),
        p_daily_rate_percent: dailyRatePercent,
        p_duration_days: durationDays,
        p_projected_profit: projectedProfit,
        p_projected_final_payout: projectedFinalPayout,
        p_start_date: startDate,
        p_maturity_date: maturityDate,
        p_status: status,
        p_reference_code: referenceCode,
      });
      if (rpcErr || !rpcContract) {
        res.status(503).json({ error: rpcErr?.message || 'Unable to create Index Fund contract.' });
        return;
      }
      res.json({ contract: rpcContract });
      return;
    }

    const { data, error } = await neonAdminDb
      .from('managed_contracts')
      .insert({
        user_id: userId,
        program_type: 'index_fund',
        plan_title: planTitle,
        account_plan_type: accountPlanType,
        tier_name: tierName,
        currency: 'EUR',
        principal_amount: Number(principalAmount.toFixed(2)),
        projected_final_payout: projectedFinalPayout,
        projected_profit: projectedProfit,
        daily_rate_percent: dailyRatePercent,
        duration_days: durationDays,
        start_date: startDate,
        maturity_date: maturityDate,
        status,
        reference_code: referenceCode,
      })
      .select()
      .single();

    if (error || !data) {
      res.status(500).json({ error: error?.message || 'Unable to create Index Fund contract.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_CONTRACT_CREATED',
      details: `Created Index Fund ${referenceCode} (€${principalAmount.toLocaleString()}) for user ${userId}`,
    });

    res.json({ contract: data });
  });

  app.patch('/api/admin/contracts/:contractId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const contractId = String(req.params.contractId || '').trim();
    if (!contractId) {
      res.status(400).json({ error: 'Contract ID is required.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const updatePayload: Record<string, unknown> = {};
    const allowedPlans = new Set(['personal', 'joint', 'family', 'retirement']);

    if (typeof body.accountPlanType === 'string' && allowedPlans.has(body.accountPlanType)) {
      updatePayload.account_plan_type = body.accountPlanType;
    }
    if (typeof body.tierName === 'string' && body.tierName.trim()) {
      updatePayload.tier_name = body.tierName.trim();
    }
    if (typeof body.planTitle === 'string' && body.planTitle.trim()) {
      updatePayload.plan_title = body.planTitle.trim();
    }
    if (body.principalAmount !== undefined) {
      const val = Number(body.principalAmount);
      if (!Number.isFinite(val) || val <= 0) {
        res.status(400).json({ error: 'Principal amount must be positive.' });
        return;
      }
      updatePayload.principal_amount = Number(val.toFixed(2));
    }
    if (body.projectedFinalPayout !== undefined) {
      const val = Number(body.projectedFinalPayout);
      if (!Number.isFinite(val) || val < 0) {
        res.status(400).json({ error: 'Projected payout must be non-negative.' });
        return;
      }
      updatePayload.projected_final_payout = Number(val.toFixed(2));
    }
    if (body.projectedProfit !== undefined) {
      const val = Number(body.projectedProfit);
      if (!Number.isFinite(val)) {
        res.status(400).json({ error: 'Invalid projected profit.' });
        return;
      }
      updatePayload.projected_profit = Number(val.toFixed(2));
    }
    if (body.dailyRatePercent !== undefined) {
      const val = Number(body.dailyRatePercent);
      if (!Number.isFinite(val) || val < 0) {
        res.status(400).json({ error: 'Daily rate must be non-negative.' });
        return;
      }
      updatePayload.daily_rate_percent = val;
    }
    if (body.durationDays !== undefined) {
      const val = Math.round(Number(body.durationDays));
      if (!Number.isFinite(val) || val <= 0) {
        res.status(400).json({ error: 'Duration days must be positive.' });
        return;
      }
      updatePayload.duration_days = val;
    }
    if (body.startDate !== undefined) {
      const d = parseValidIsoDate(body.startDate);
      if (!d) {
        res.status(400).json({ error: 'Invalid start date.' });
        return;
      }
      updatePayload.start_date = d;
    }
    if (body.maturityDate !== undefined) {
      const d = parseValidIsoDate(body.maturityDate);
      if (!d) {
        res.status(400).json({ error: 'Invalid maturity date.' });
        return;
      }
      updatePayload.maturity_date = d;
    }
    if (body.status === 'active' || body.status === 'matured') {
      updatePayload.status = body.status;
    }
    if (typeof body.referenceCode === 'string' && body.referenceCode.trim()) {
      updatePayload.reference_code = body.referenceCode.trim();
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcContract, error: rpcErr } = await req.db.rpc('admin_update_contract', {
        p_contract_id: contractId,
        p_account_plan_type: (updatePayload.account_plan_type as string | undefined) ?? null,
        p_tier_name: (updatePayload.tier_name as string | undefined) ?? null,
        p_plan_title: (updatePayload.plan_title as string | undefined) ?? null,
        p_principal_amount: (updatePayload.principal_amount as number | undefined) ?? null,
        p_daily_rate_percent: (updatePayload.daily_rate_percent as number | undefined) ?? null,
        p_duration_days: (updatePayload.duration_days as number | undefined) ?? null,
        p_projected_profit: (updatePayload.projected_profit as number | undefined) ?? null,
        p_projected_final_payout: (updatePayload.projected_final_payout as number | undefined) ?? null,
        p_start_date: (updatePayload.start_date as string | undefined) ?? null,
        p_maturity_date: (updatePayload.maturity_date as string | undefined) ?? null,
        p_status: (updatePayload.status as string | undefined) ?? null,
        p_reference_code: (updatePayload.reference_code as string | undefined) ?? null,
      });
      if (rpcErr || !rpcContract) {
        res.status(503).json({ error: rpcErr?.message || 'Unable to update Index Fund contract.' });
        return;
      }
      res.json({ contract: rpcContract });
      return;
    }

    const { data, error } = await neonAdminDb
      .from('managed_contracts')
      .update(updatePayload)
      .eq('id', contractId)
      .select()
      .single();

    if (error || !data) {
      res.status(404).json({ error: error?.message || 'Index contract not found.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_CONTRACT_EDITED',
      details: `Updated Index Fund contract ${data.reference_code} (${contractId})`,
    });

    res.json({ contract: data });
  });

  app.delete('/api/admin/contracts/:contractId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const contractId = String(req.params.contractId || '').trim();
    if (!contractId) {
      res.status(400).json({ error: 'Contract ID is required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { error: rpcErr } = await req.db.rpc('admin_delete_contract', { p_contract_id: contractId });
      if (rpcErr) {
        res.status(503).json({ error: rpcErr.message });
        return;
      }
      res.json({ ok: true });
      return;
    }

    const { error } = await neonAdminDb.from('managed_contracts').delete().eq('id', contractId);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_CONTRACT_DELETED',
      details: `Removed Index Fund contract ${contractId}`,
    });

    res.json({ ok: true });
  });

  app.post('/api/admin/notifications', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const allowedTypes = new Set(['security', 'transaction', 'kyc', 'market', 'announcement']);
    const type = typeof req.body?.type === 'string' && allowedTypes.has(req.body.type) ? req.body.type : 'announcement';

    if (!userId || !title || !message) {
      res.status(400).json({ error: 'userId, title, and message are required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcNotif, error: rpcErr } = await req.db.rpc('admin_send_notification', {
        p_target_user_id: userId,
        p_title: title,
        p_message: message,
        p_type: type,
      });
      if (rpcErr || !rpcNotif) {
        res.status(503).json({ error: rpcErr?.message || 'Unable to dispatch notification.' });
        return;
      }
      res.json({ notification: rpcNotif });
      return;
    }

    const { data, error } = await neonAdminDb
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        message,
        type,
      })
      .select()
      .single();

    if (error || !data) {
      res.status(500).json({ error: error?.message || 'Unable to dispatch notification.' });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ADMIN_NOTIFICATION_SENT',
      details: `Sent ${type} notification "${title}" to user ${userId}`,
    });

    res.json({ notification: data });
  });

  app.post('/api/admin/announcements', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.db || !req.profile) {
      res.status(503).json({ error: 'Neon database unavailable.' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'Market Intelligence';
    const priority = req.body?.priority === 'low' || req.body?.priority === 'medium' ? req.body.priority : 'high';

    if (!title || !content) {
      res.status(400).json({ error: 'Announcement title and content are required.' });
      return;
    }

    if (!req.isServiceRole || !neonAdminDb) {
      const { data: rpcAnc, error: rpcErr } = await req.db.rpc('admin_create_announcement', {
        p_title: title,
        p_content: content,
        p_category: category,
        p_priority: priority,
      });
      if (rpcErr || !rpcAnc) {
        res.status(503).json({ error: rpcErr?.message || 'Unable to publish announcement.' });
        return;
      }
      res.json({ announcement: rpcAnc });
      return;
    }

    const { data, error } = await neonAdminDb
      .from('announcements')
      .insert({ title, content, category, priority })
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await neonAdminDb.from('audit_logs').insert({
      actor_user_id: req.profile.id,
      actor_email: req.profile.email,
      action: 'ANNOUNCEMENT_PUBLISHED',
      details: `Published executive broadcast: ${title}`,
    });

    res.json({ announcement: data });
  });

  // --------------------------------------------------------------------------
  // SERVER-SIDE EXTERNAL DATA PROXIES (Allowlisted URLs Only, No SSRF)
  // --------------------------------------------------------------------------
  app.get('/api/market/crypto', async (_req: Request, res: Response) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const upstream = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true',
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      if (!upstream.ok) {
        res.status(502).json({ error: 'Upstream pricing unavailable' });
        return;
      }
      const data = await upstream.json();
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Live crypto feed timeout' });
    }
  });

  app.get('/api/news/live', async (_req: Request, res: Response) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const upstream = await fetch('https://www.coindesk.com/arc/outboundfeeds/rss/', {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!upstream.ok) {
        res.status(502).json({ error: 'RSS feed unavailable' });
        return;
      }
      const xml = await upstream.text();
      res.type('application/xml').send(xml);
    } catch {
      res.status(502).json({ error: 'RSS gateway timeout' });
    }
  });

  // --------------------------------------------------------------------------
  // VITE DEV MIDDLEWARE OR PRODUCTION STATIC SERVING
  // --------------------------------------------------------------------------
  if (process.env.VERCEL) {
    // Vercel serves the Vite build output as static assets and invokes this
    // Express app for requests that do not match a static file, including /api/*.
  } else if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
  return app;
}

// Vercel detects this root server.ts export as the Express application. The
// Vite build remains the static output, while unmatched requests reach Express.
const app = await createApp();
export default app;

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kronberg Capital server listening on http://0.0.0.0:${PORT}`);
    if (isNeonConfiguredServer) void ensureAssetsSeeded();
  });
  const closeNeonPool = () => { void neonPool?.end(); };
  process.once('SIGINT', closeNeonPool);
  process.once('SIGTERM', closeNeonPool);
}

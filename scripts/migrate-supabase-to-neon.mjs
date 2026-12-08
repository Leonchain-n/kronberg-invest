import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;
const sourceUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const sourceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const targetUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '';

if (!sourceUrl || !sourceKey || !targetUrl) {
  throw new Error('Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and DATABASE_URL in .env before migrating.');
}

const pool = new Pool({ connectionString: targetUrl, max: 4 });
const tables = [
  ['profiles', 'id'],
  ['assets', 'id'],
  ['portfolio_holdings', 'id'],
  ['transactions', 'id'],
  ['managed_contracts', 'id'],
  ['notifications', 'id'],
  ['announcements', 'id'],
  ['watchlist', 'id'],
  ['audit_logs', 'id'],
  ['advisory_inquiries', 'id'],
];

async function fetchAllRows(table) {
  const all = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const response = await fetch(`${sourceUrl}/rest/v1/${table}?select=*`, {
      headers: {
        apikey: sourceKey,
        Authorization: `Bearer ${sourceKey}`,
        Range: `${offset}-${offset + pageSize - 1}`,
        Prefer: 'count=exact',
      },
    });
    if (!response.ok) throw new Error(`Source table ${table} export failed (HTTP ${response.status}).`);
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error(`Source table ${table} returned an unexpected response.`);
    all.push(...page);
    if (page.length < pageSize) return all;
  }
}

async function upsertRows(client, table, conflictColumn, rows) {
  if (!rows.length) return;
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const placeholders = [];
  const values = [];
  let parameter = 1;

  for (const row of rows) {
    placeholders.push(`(${columns.map((column) => {
      values.push(row[column] ?? null);
      return `$${parameter++}`;
    }).join(', ')})`);
  }

  const quotedColumns = columns.map((column) => `"${column.replaceAll('"', '""')}"`).join(', ');
  const updateColumns = columns.filter((column) => column !== conflictColumn);
  const conflict = updateColumns.length
    ? `DO UPDATE SET ${updateColumns.map((column) => `"${column}" = EXCLUDED."${column}"`).join(', ')}`
    : 'DO NOTHING';

  await client.query(
    `INSERT INTO public."${table}" (${quotedColumns}) VALUES ${placeholders.join(', ')} ON CONFLICT ("${conflictColumn}") ${conflict}`,
    values,
  );
}

async function fetchAllAuthUsers() {
  const users = [];
  const pageSize = 500;
  for (let page = 1; ; page += 1) {
    const response = await fetch(`${sourceUrl}/auth/v1/admin/users?page=${page}&per_page=${pageSize}`, {
      headers: { apikey: sourceKey, Authorization: `Bearer ${sourceKey}` },
    });
    if (!response.ok) throw new Error(`Supabase Auth user export failed (HTTP ${response.status}).`);
    const payload = await response.json();
    const batch = Array.isArray(payload.users) ? payload.users : [];
    users.push(...batch);
    if (batch.length < pageSize) return users;
  }
}

try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const authUsers = await fetchAllAuthUsers();
    await client.query('ALTER TABLE public."user" DISABLE TRIGGER neon_auth_user_sync');
    await client.query('ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created');
    await client.query('ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_verified');

    for (const user of authUsers) {
      if (!user.id || !user.email) continue;
      const createdAt = user.created_at || new Date().toISOString();
      const updatedAt = user.updated_at || createdAt;
      const emailVerified = Boolean(user.email_confirmed_at || user.confirmed_at);
      await client.query(
        `INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data)
         VALUES ($1::uuid, lower($2), $3, $4::jsonb)
         ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, email_confirmed_at = EXCLUDED.email_confirmed_at, raw_user_meta_data = EXCLUDED.raw_user_meta_data`,
        [user.id, user.email, emailVerified ? (user.email_confirmed_at || user.confirmed_at || updatedAt) : null, JSON.stringify(user.user_metadata || {})],
      );
    }

    const profileRows = await fetchAllRows('profiles');
    const profileById = new Map(profileRows.map((row) => [String(row.id), row]));

    for (const [table, conflictColumn] of tables) {
      const rows = table === 'profiles' ? profileRows : await fetchAllRows(table);
      if (table === 'profiles') {
        for (const row of rows) row.two_factor_enabled = false;
      }
      await upsertRows(client, table, conflictColumn, rows);
      console.log(`Migrated ${rows.length} ${table} rows.`);
    }

    for (const user of authUsers) {
      if (!user.id || !user.email) continue;
      const profile = profileById.get(String(user.id)) || {};
      const metadata = user.user_metadata || {};
      const createdAt = user.created_at || new Date().toISOString();
      const updatedAt = user.updated_at || createdAt;
      const emailVerified = Boolean(user.email_confirmed_at || user.confirmed_at);
      const name = profile.full_name || metadata.full_name || metadata.name || user.email.split('@')[0];
      const rawMetadata = {
        ...metadata,
        full_name: name,
        phone: profile.phone || metadata.phone || '',
        country: profile.country || metadata.country || 'United Kingdom',
        referral_code: profile.referral_code || metadata.referral_code || null,
      };
      const role = profile.role === 'admin' ? 'admin' : 'user';

      await client.query(
        `INSERT INTO public."user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt", role, banned, "twoFactorEnabled", phone, country, "referralCode")
         VALUES ($1, $2, lower($3), $4, $5, $6, $7, $8, false, false, $9, $10, $11)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, "emailVerified" = EXCLUDED."emailVerified", image = EXCLUDED.image, "updatedAt" = EXCLUDED."updatedAt", role = EXCLUDED.role, phone = EXCLUDED.phone, country = EXCLUDED.country, "referralCode" = EXCLUDED."referralCode"`,
        [user.id, name, user.email, emailVerified, metadata.avatar_url || metadata.picture || null, createdAt, updatedAt, role, rawMetadata.phone, rawMetadata.country, rawMetadata.referral_code],
      );
      await client.query(
        `INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data)
         VALUES ($1::uuid, lower($2), $3, $4::jsonb)
         ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, email_confirmed_at = EXCLUDED.email_confirmed_at, raw_user_meta_data = EXCLUDED.raw_user_meta_data`,
        [user.id, user.email, emailVerified ? (user.email_confirmed_at || user.confirmed_at || updatedAt) : null, JSON.stringify(rawMetadata)],
      );
    }

    await client.query('ALTER TABLE public."user" ENABLE TRIGGER neon_auth_user_sync');
    await client.query('ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created');
    await client.query('ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_verified');
    await client.query('COMMIT');
    console.log(`Migrated ${authUsers.length} Supabase Auth identities (without passwords or old sessions).`);
    console.log('Existing TOTP factors were not transferred; users must enroll again in Neon-backed TOTP.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}

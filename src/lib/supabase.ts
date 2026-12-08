import { isNeonConfigured } from './auth-client';

type QueryFilter = { column: string; value: unknown };
type QueryPayload = { table: string; action: string; columns?: string; payload?: unknown; conflict?: string; filters?: QueryFilter[]; sort?: { column: string; ascending: boolean }; limit?: number; single?: 'single' | 'maybe'; count?: boolean; head?: boolean };

async function neonRequest(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) return { data: null, error: { message: payload.error || 'Neon request failed.' }, count: null };
  return payload;
}

class BrowserNeonQuery implements PromiseLike<any> {
  private query: QueryPayload;
  constructor(table: string) { this.query = { table, action: 'select', columns: '*' }; }
  select(columns = '*', options?: { count?: string; head?: boolean }) { this.query.columns = columns; this.query.count = options?.count === 'exact'; this.query.head = options?.head; return this; }
  insert(payload: unknown) { this.query.action = 'insert'; this.query.payload = payload; return this; }
  upsert(payload: unknown, options?: { onConflict?: string }) { this.query.action = 'upsert'; this.query.payload = payload; this.query.conflict = options?.onConflict; return this; }
  update(payload: unknown) { this.query.action = 'update'; this.query.payload = payload; return this; }
  delete() { this.query.action = 'delete'; return this; }
  eq(column: string, value: unknown) { (this.query.filters ||= []).push({ column, value }); return this; }
  order(column: string, options?: { ascending?: boolean }) { this.query.sort = { column, ascending: options?.ascending !== false }; return this; }
  limit(value: number) { this.query.limit = value; return this; }
  single() { this.query.single = 'single'; return this; }
  maybeSingle() { this.query.single = 'maybe'; return this; }
  then<TResult1 = any, TResult2 = never>(onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null) { return neonRequest('/api/db/query', this.query).then(onfulfilled, onrejected); }
}

const neonClient = {
  from: (table: string) => new BrowserNeonQuery(table),
  rpc: (name: string, args?: Record<string, unknown>) => neonRequest('/api/db/rpc', { name, args: args || {} }),
};

// Kept as a compatibility name while existing UI data calls move to the Neon-backed API.
export const isSupabaseConfigured = isNeonConfigured;
export const supabase = isNeonConfigured ? neonClient as any : null;
export async function getAccessToken(): Promise<string | null> { return null; }

import type { Pool, PoolClient } from 'pg';

type Result<T = any> = { data: T; error: { message: string } | null; count: number | null };
const ident = (value: string) => {
  if (!/^[a-z_][a-z0-9_]*$/i.test(value)) throw new Error('Invalid database identifier.');
  return `"${value}"`;
};

export class NeonDatabaseClient {
  private pool: Pool;
  private userId: string | null;
  constructor(pool: Pool, userId: string | null = null) { this.pool = pool; this.userId = userId; }
  from(table: string) { return new NeonQuery(this.pool, this.userId, table); }
  async rpc(name: string, args: Record<string, unknown> = {}): Promise<Result> {
    let client: PoolClient | undefined;
    try {
      client = await this.pool.connect();
      await client.query('BEGIN');
      if (this.userId) {
        await client.query('SET LOCAL ROLE kronberg_app');
        await client.query("select set_config('kronberg.user_id', $1, true)", [this.userId]);
      }
      const keys = Object.keys(args);
      const sql = `select to_jsonb(public.${ident(name)}(${keys.map((k) => `${ident(k)} => $${keys.indexOf(k) + 1}`).join(', ')})) as result`;
      const { rows } = await client.query(sql, keys.map((key) => args[key]));
      await client.query('COMMIT');
      return { data: rows[0]?.result ?? null, error: null, count: null };
    } catch (error) {
      if (client) await client.query('ROLLBACK').catch(() => undefined);
      return { data: null, error: { message: (error as Error).message }, count: null };
    } finally { client?.release(); }
  }
}

class NeonQuery implements PromiseLike<Result> {
  private pool: Pool;
  private userId: string | null;
  private table: string;
  private action: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
  private columns = '*'; private payload: any; private conflict = 'id';
  private filters: Array<[string, unknown]> = []; private sort?: [string, boolean]; private max?: number;
  private singleMode: 'single' | 'maybe' | null = null; private countMode = false; private head = false;
  constructor(pool: Pool, userId: string | null, table: string) { this.pool = pool; this.userId = userId; this.table = table; ident(table); }
  select(columns = '*', options?: { count?: string; head?: boolean }) { this.columns = columns; this.countMode = options?.count === 'exact'; this.head = Boolean(options?.head); return this; }
  insert(payload: any) { this.action = 'insert'; this.payload = payload; return this; }
  upsert(payload: any, options?: { onConflict?: string }) { this.action = 'upsert'; this.payload = payload; this.conflict = options?.onConflict || 'id'; return this; }
  update(payload: any) { this.action = 'update'; this.payload = payload; return this; }
  delete() { this.action = 'delete'; return this; }
  eq(column: string, value: unknown) { this.filters.push([column, value]); return this; }
  order(column: string, options?: { ascending?: boolean }) { this.sort = [column, options?.ascending !== false]; return this; }
  limit(value: number) { this.max = value; return this; }
  single() { this.singleMode = 'single'; return this; }
  maybeSingle() { this.singleMode = 'maybe'; return this; }
  then<TResult1 = Result, TResult2 = never>(onfulfilled?: ((value: Result) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null): Promise<TResult1 | TResult2> { return this.run().then(onfulfilled, onrejected); }
  private async run(): Promise<Result> {
    let client: PoolClient | undefined;
    try {
      client = await this.pool.connect(); await client.query('BEGIN');
      if (this.userId) {
        await client.query('SET LOCAL ROLE kronberg_app');
        await client.query("select set_config('kronberg.user_id', $1, true)", [this.userId]);
      }
      const table = `public.${ident(this.table)}`; const values: unknown[] = [];
      const where = this.filters.map(([column, value]) => { values.push(value); return `${ident(column)} = $${values.length}`; });
      let sql = ''; let returning = this.head ? '' : ' RETURNING *';
      if (this.action === 'select') {
        const cols = this.columns === '*' ? '*' : this.columns.split(',').map((c) => ident(c.trim())).join(',');
        sql = `SELECT ${this.head ? '1' : cols} FROM ${table}${where.length ? ` WHERE ${where.join(' AND ')}` : ''}${this.sort ? ` ORDER BY ${ident(this.sort[0])} ${this.sort[1] ? 'ASC' : 'DESC'}` : ''}${this.max ? ` LIMIT ${Math.max(0, Math.floor(this.max))}` : ''}`;
      } else if (this.action === 'insert' || this.action === 'upsert') {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload];
        if (!rows.length) { await client.query('COMMIT'); return { data: [], error: null, count: 0 }; }
        const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
        const tuples = rows.map((row) => `(${columns.map((col) => { values.push(row[col] ?? null); return `$${values.length}`; }).join(',')})`);
        const conflict = this.action === 'upsert' ? ` ON CONFLICT (${ident(this.conflict)}) DO UPDATE SET ${columns.filter((c) => c !== this.conflict).map((c) => `${ident(c)} = EXCLUDED.${ident(c)}`).join(',') || `${ident(this.conflict)} = EXCLUDED.${ident(this.conflict)}`}` : '';
        sql = `INSERT INTO ${table} (${columns.map(ident).join(',')}) VALUES ${tuples.join(',')}${conflict}${returning}`;
      } else {
        if (this.action === 'update') {
          const set = Object.entries(this.payload || {}).map(([col, value]) => { values.push(value); return `${ident(col)} = $${values.length}`; });
          sql = `UPDATE ${table} SET ${set.join(',')}${where.length ? ` WHERE ${where.join(' AND ')}` : ''}${returning}`;
        } else sql = `DELETE FROM ${table}${where.length ? ` WHERE ${where.join(' AND ')}` : ''}${returning}`;
      }
      const result = await client.query(sql, values); await client.query('COMMIT');
      let data: any = this.head ? null : result.rows;
      if (this.singleMode) {
        if (result.rows.length > 1 || (!result.rows.length && this.singleMode === 'single')) throw new Error('Expected one row, but query returned a different number of rows.');
        data = result.rows[0] ?? null;
      }
      return { data, error: null, count: this.countMode ? result.rowCount : null };
    } catch (error) {
      if (client) await client.query('ROLLBACK').catch(() => undefined);
      return { data: null, error: { message: (error as Error).message }, count: null };
    } finally { client?.release(); }
  }
}

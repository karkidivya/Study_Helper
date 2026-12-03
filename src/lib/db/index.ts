import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

type DB = ReturnType<typeof drizzleNeon<typeof schema>>;

/**
 * Neon's HTTP driver in production (works on Cloudflare Workers), plain
 * node-postgres for a local database during development. Both expose the same
 * Drizzle query API; code never uses interactive transactions, which the
 * Neon HTTP driver does not support.
 *
 * Created lazily so `next build` does not need DATABASE_URL for static pages.
 */
let instance: DB | null = null;

function create(): DB {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]|^postgres(ql)?:\/\/(localhost|127\.0\.0\.1)/.test(url) ||
    url.startsWith('postgresql:///') || url.startsWith('postgres:///');
  if (isLocal) {
    return drizzlePg(new Pool({ connectionString: url }), { schema }) as unknown as DB;
  }
  return drizzleNeon(neon(url), { schema });
}

export const db = new Proxy({} as DB, {
  get(_t, prop) {
    if (!instance) instance = create();
    const value = Reflect.get(instance, prop);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

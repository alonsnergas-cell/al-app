import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

let client: SupabaseClient | null = null;

/** Server-only database client (service role). Never sent to the browser. */
export function db(): SupabaseClient {
  if (!client) client = createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false } });
  return client;
}

/** Throws on a database error, returns the data otherwise. */
export function ok<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

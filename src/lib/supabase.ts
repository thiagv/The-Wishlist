import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const supabaseConfigured = Boolean(url && key && !url.includes('YOUR_PROJECT_REF'));

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function supabaseConfigHint(): { url: string; hasKey: boolean } {
  return { url: url || '(not set)', hasKey: Boolean(key && !key.includes('YOUR_SUPABASE')) };
}

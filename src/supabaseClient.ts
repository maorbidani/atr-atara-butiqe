import { createClient } from '@supabase/supabase-js';

const FALLBACK_SUPABASE_URL = 'https://heoavufmsjvtoaranxpa.supabase.co';
const FALLBACK_SUPABASE_ANON_KEY = 'sb_publishable_74JwXlKfD8K-qsCW2EGxWw_vrDSG6bt';

function resolveSupabaseUrl(): string {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  if (envUrl && /^https?:\/\/.+/.test(envUrl) && envUrl !== 'https://supabase.co') {
    return envUrl;
  }
  return FALLBACK_SUPABASE_URL;
}

function resolveSupabaseAnonKey(): string {
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (envKey && envKey !== 'undefined' && envKey !== 'null') {
    return envKey;
  }
  return FALLBACK_SUPABASE_ANON_KEY;
}

const supabaseUrl = resolveSupabaseUrl();
const supabaseAnonKey = resolveSupabaseAnonKey();

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
export const STORE_TABLE = 'store_data';
export const MAIN_STORE_ROW_ID = 'main_store';

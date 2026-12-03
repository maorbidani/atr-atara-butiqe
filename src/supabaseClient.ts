import { createClient, SupabaseClient } from '@supabase/supabase-js';

const FALLBACK_SUPABASE_URL = 'https://heoavufmsjvtoaranxpa.supabase.co';
const FALLBACK_SUPABASE_ANON_KEY = 'sb_publishable_74JwXlKfD8K-qsCW2EGxWw_vrDSG6bt';

function resolveSupabaseUrl(): string {
  try {
    const envUrl = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim();
    if (envUrl && /^https?:\/\/.+/.test(envUrl) && envUrl !== 'https://supabase.co') {
      return envUrl;
    }
  } catch {
    // ignore env read errors
  }
  return FALLBACK_SUPABASE_URL;
}

function resolveSupabaseAnonKey(): string {
  try {
    const envKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
    if (envKey && envKey !== 'undefined' && envKey !== 'null') {
      return envKey;
    }
  } catch {
    // ignore env read errors
  }
  return FALLBACK_SUPABASE_ANON_KEY;
}

let supabaseInstance: SupabaseClient | null = null;

try {
  const supabaseUrl = resolveSupabaseUrl();
  const supabaseAnonKey = resolveSupabaseAnonKey();
  supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
} catch (err) {
  console.warn('Supabase initialization failed, falling back to local mode:', err);
  try {
    supabaseInstance = createClient(FALLBACK_SUPABASE_URL, FALLBACK_SUPABASE_ANON_KEY);
  } catch {
    supabaseInstance = null;
  }
}

export const supabase = supabaseInstance;
export const STORE_TABLE = 'store_data';
export const ORDERS_TABLE = 'orders';
export const MAIN_STORE_ROW_ID = 'main_store';

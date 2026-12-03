import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  'https://supabase.co';

const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  'sb_publishable_74JwXlKfD8K-qsCW2EGxWw_vrDSG6bt';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
export const STORE_TABLE = 'store_data';
export const MAIN_STORE_ROW_ID = 'main_store';

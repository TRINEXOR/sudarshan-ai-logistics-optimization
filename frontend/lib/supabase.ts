import { createClient } from '@supabase/supabase-js'
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL      || ''
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Placeholders keep the module importable/buildable when env vars are unset
// (e.g. a fresh clone). isSupabaseConfigured() still reports the real state.
export const supabase = createClient(
  URL || 'https://placeholder.supabase.co',
  KEY || 'placeholder-anon-key',
  { auth: { autoRefreshToken:true, persistSession:true, detectSessionInUrl:true } },
)

/** True only when real project credentials are set (not the .env.local placeholders). */
export function isSupabaseConfigured(): boolean {
  if (!URL || !KEY) return false
  if (URL.includes('your-project-id')) return false
  if (KEY.includes('your-anon')) return false
  return URL.startsWith('http') && KEY.length > 20
}

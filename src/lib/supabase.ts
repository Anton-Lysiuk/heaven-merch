import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
export const isConfigured = Boolean(url && key)
export const supabase = isConfigured ? createClient(url!, key!, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null
export const BUCKET = 'merch-images'
export function imageUrl(path: string): string {
  if (path.startsWith('/images/')) return import.meta.env.BASE_URL + path.slice(1)
  if (path.startsWith('data:image/')) return path
  if (!path || !supabase) return ''
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
export function requireSupabase() {
  if (!supabase) throw new Error('Supabase не налаштовано.')
  return supabase
}

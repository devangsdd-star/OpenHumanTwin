import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey)
export const supabase: SupabaseClient | null = hasSupabaseConfig
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

export type AppUser = { id: string; email: string }

const DEMO_SESSION_KEY = 'oht-demo-session'
export function getDemoUser(): AppUser | null {
  try { return JSON.parse(localStorage.getItem(DEMO_SESSION_KEY) || 'null') as AppUser | null }
  catch { return null }
}
export function setDemoUser(email: string) {
  const normalized = email.trim().toLowerCase()
  const user = { id: `demo-${normalized}`, email: normalized }
  localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user))
  return user
}
export function clearDemoUser() { localStorage.removeItem(DEMO_SESSION_KEY) }

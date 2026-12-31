import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { normalizeEmail } from './email'
import { SOLO_PAGE } from './soloPage'

// Cloud sync layer (Supabase).
//
// - Auth: email OTP (6-digit code), restricted to a whitelist of emails
//   enforced server-side (see supabase/migrations). The code flow is used
//   instead of magic links because on iOS a link opens Safari, not the
//   installed PWA, so the session would land in the wrong context.
// - The app always works fully offline against IndexedDB; signing in only
//   adds sync on top (see linksSync.ts).
//
// Config comes from .env.local (dev) / repo Actions secrets (Pages build):
//   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// `npm run dev` runs fully local and signed out (no sign-in cards, no sync
// attempts, demo data from devDemo.ts). `npm run dev:auth` turns the real
// Supabase layer on to test login and sync. Built apps are unaffected.
const devOffline = import.meta.env.DEV && !import.meta.env.VITE_DEV_AUTH

// A solo app (SH2) never syncs and never signs in, even where the dashboard is signed in on the same address.
export const syncEnabled = Boolean(supabaseUrl && supabaseAnonKey) && !devOffline && !SOLO_PAGE

export const supabase: SupabaseClient<Database> | null = syncEnabled
  ? createClient<Database>(supabaseUrl!, supabaseAnonKey!)
  : null

/** GoTrue wraps the whitelist trigger's exception in an opaque 500: "Database
 *  error saving new user", code `unexpected_failure`. Nothing more specific
 *  reaches the client, so match either signal (a wording change keeps one). */
export function isWhitelistRejection(error: {
  message?: string | undefined
  code?: string | undefined
  status?: number | undefined
}): boolean {
  return /database error/i.test(error.message ?? '') || (error.status === 500 && error.code === 'unexpected_failure')
}

/** Email a 6-digit sign-in code. Fails if the email isn't whitelisted. */
export async function requestLoginCode(email: string): Promise<void> {
  if (!supabase) throw new Error('Sync is not configured')
  const { error } = await supabase.auth.signInWithOtp({ email: normalizeEmail(email) })
  if (error) {
    if (isWhitelistRejection(error)) {
      throw new Error('Questa email non è invitata in questa dashboard.')
    }
    throw error
  }
}

/** Complete sign-in with the emailed code. */
export async function verifyLoginCode(email: string, code: string): Promise<void> {
  if (!supabase) throw new Error('Sync is not configured')
  const { error } = await supabase.auth.verifyOtp({
    email: normalizeEmail(email),
    token: code.trim(),
    type: 'email',
  })
  if (error) throw error
}

/** Sign out on THIS device only: the library's default ('global') would also
 *  end the sessions of the owner's other devices (RV2). */
export async function signOut(): Promise<void> {
  await supabase?.auth.signOut({ scope: 'local' })
}

import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { authStore } from './authStore'

/** Current Supabase session (null = signed out, undefined = still loading).
 *  Reads the one app-wide store (authStore.ts): one auth listener in total. */
export function useAuth(): Session | null | undefined {
  return useSyncExternalStore(authStore.subscribe, authStore.getSession)
}

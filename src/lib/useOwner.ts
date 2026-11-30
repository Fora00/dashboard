import { useSyncExternalStore } from 'react'
import { authStore } from './authStore'

/**
 * Whether the signed-in user is the dashboard owner (undefined = loading).
 * Reads the app-wide store (authStore.ts): `is_owner` is asked once per user
 * change, and the last successful answer is cached per user id, so the owner
 * keeps owner features offline instead of flipping to false when the rpc fails.
 */
export function useOwner(): boolean | undefined {
  const owner = useSyncExternalStore(authStore.subscribe, authStore.getOwner)
  // `npm run dev` only (never in the built app): localhost always shows the
  // owner-only projects (Life…), signed in or not. Data stays local anyway.
  if (import.meta.env.DEV) return true
  return owner
}

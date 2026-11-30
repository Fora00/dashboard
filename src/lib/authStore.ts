import type { Session } from '@supabase/supabase-js'
import { readCachedOwner, resolveOwner, type OwnerResult } from './ownerCache'
import { supabase } from './sync'

// One app-wide auth + owner store (C6). Every `useAuth` / `useOwner` reads it
// through useSyncExternalStore, so the app holds ONE onAuthStateChange
// listener (not one per mounted component) and asks `is_owner` once per user
// change, not on every token refresh of every mounted component.
//
// - session: undefined = still loading, null = signed out.
// - owner: the rpc answer for the current user; until it lands, the answer
//   cached per user id (ownerCache.ts), so the owner keeps owner features
//   offline. A failed check (offline, server error) is retried on the next
//   auth event for the same user (sign-in, token refresh), never in a loop.
//
// The store starts listening on its first subscriber and then stays up for the
// app's lifetime (auth is app-wide; one listener is cheap).

export interface AuthDeps {
  /** Current session at startup (supabase.auth.getSession). */
  getSession: () => Promise<Session | null>
  /** Subscribe to session changes; returns the unsubscribe. */
  onAuthChange: (cb: (session: Session | null) => void) => () => void
  /** The is_owner rpc. */
  isOwnerRpc: () => PromiseLike<OwnerResult>
  /** Defaults to ownerCache.readCachedOwner / resolveOwner (tests pass in-memory ones). */
  readCachedOwner?: (userId: string) => boolean | undefined
  resolveOwner?: (userId: string, result: OwnerResult | null) => boolean
}

export interface AuthStore {
  subscribe: (listener: () => void) => () => void
  getSession: () => Session | null | undefined
  /** Owner flag for the current session: undefined = loading, false when signed out. */
  getOwner: () => boolean | undefined
}

export function createAuthStore(deps: AuthDeps | null): AuthStore {
  const readCached = deps?.readCachedOwner ?? readCachedOwner
  const resolve = deps?.resolveOwner ?? ((id: string, r: OwnerResult | null) => resolveOwner(id, r))

  let session: Session | null | undefined = deps ? undefined : null
  let started = false
  // The rpc answer, tagged with its user so a previous user's answer is never returned.
  let answer: { userId: string; owner: boolean } | undefined
  // User whose check is in flight or settled with a real answer.
  let checkedFor: string | null = null
  const listeners = new Set<() => void>()

  const notify = () => listeners.forEach((l) => l())

  function checkOwner() {
    const userId = session?.user.id
    if (!deps || !userId || checkedFor === userId) return
    checkedFor = userId
    void Promise.resolve()
      .then(() => deps.isOwnerRpc())
      .then(
        (res) => res,
        () => null,
      )
      .then((res) => {
        const failed = !res || Boolean(res.error)
        const owner = resolve(userId, res)
        // Signed out or switched user meanwhile: drop it.
        if (session?.user.id !== userId) return
        // Failed: keep the cached/false fallback, but let the next auth event retry.
        if (failed) checkedFor = null
        if (answer?.userId === userId && answer.owner === owner) return
        answer = { userId, owner }
        notify()
      })
  }

  function setSession(next: Session | null) {
    const prevUser = session?.user.id ?? null
    const nextUser = next?.user.id ?? null
    session = next
    if (nextUser !== prevUser) {
      checkedFor = null
      if (answer && answer.userId !== nextUser) answer = undefined
    }
    checkOwner()
    notify()
  }

  function start() {
    if (started || !deps) return
    started = true
    deps.onAuthChange((s) => setSession(s))
    void deps.getSession().then(
      (s) => {
        // An auth event may already have answered (it is newer).
        if (session === undefined) setSession(s)
      },
      () => {
        if (session === undefined) setSession(null)
      },
    )
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      start()
      return () => listeners.delete(listener)
    },
    getSession: () => session,
    getOwner() {
      if (!deps || session === null) return false
      const userId = session?.user.id
      if (session === undefined || !userId) return undefined
      if (answer?.userId === userId) return answer.owner
      return readCached(userId)
    },
  }
}

/** The app's store, over the real Supabase client (signed out for good when sync is off). */
export const authStore = createAuthStore(
  supabase
    ? {
        getSession: async () => (await supabase!.auth.getSession()).data.session,
        onAuthChange: (cb) => {
          const { data } = supabase!.auth.onAuthStateChange((_event, s) => cb(s))
          return () => data.subscription.unsubscribe()
        },
        isOwnerRpc: () => supabase!.rpc('is_owner'),
      }
    : null,
)

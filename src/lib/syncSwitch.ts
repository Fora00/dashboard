import { liveQuery } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { setSyncGate, type CloudSync, type SyncGate } from './cloudSync'
import { db } from './db'
import { readCachedOwner, resolveOwner } from './ownerCache'
import { flush as flushPrefs, onPrefsPulled, setSyncPref } from './projectPrefsSync'
import { supabase } from './sync'
import { useOwner } from './useOwner'

// SY1 sync switch: cloud sync is a per-user, per-project choice.
//
// The choice lives in project_prefs.sync (synced by projectPrefsSync, the one
// engine that always syncs): true on, false device-only, null = the role
// default (owner on, guest off). Every other engine asks this gate before each
// flush, pull and realtime event (cloudSync.ts, SyncGate). Signed out nothing
// syncs anyway; local data is never touched by the switch.
//
// Freshness: a stored choice may be stale (turned off on another device while
// this one was closed or in the background). So the gate answers only after a
// project_prefs pull of this session for this user, re-required whenever the
// app was hidden or went offline. If that pull fails, or we are offline (then
// nothing syncs anyway), the locally stored choice is used. No answer within
// FRESH_TIMEOUT_MS, or an owner check that cannot answer, is an error: the
// engine stays closed for that attempt (fail closed) and retries when the
// gate notifies (prefs pulled or changed).

/** Projects synced to owner-only tables (Events and Cucina are public pages with owner-only data). */
const OWNER_ONLY_SYNCED = new Set([
  'climb-wishlist',
  'cucina',
  'events',
  'gift-ideas',
  'life',
  'meal-diary',
  'money',
  'siti',
  'tarocchi',
])

/** Pure: may this user delete `projectId`'s cloud copy? Mirrors the scope of
 *  the delete_my_cloud_copy RPC (latest definition: migration
 *  20261215120000_cucina_food_notes.sql):
 *  Learning = the caller's own rows, for anyone; the owner-only projects =
 *  every row, owner only; shared projects never. */
export function cloudDeleteAllowed(projectId: string, isOwner: boolean): boolean {
  if (projectId === 'learning') return true
  return isOwner && OWNER_ONLY_SYNCED.has(projectId)
}

/** Pure: the effective choice and whether it is the role default. */
export function effectiveSync(
  stored: boolean | null | undefined,
  isOwner: boolean,
): { on: boolean; isDefault: boolean } {
  if (typeof stored === 'boolean') return { on: stored, isDefault: false }
  return { on: isOwner, isDefault: true }
}

export interface SwitchDeps {
  /** The stored choice for one project (undefined/null = none). */
  readChoice: (projectId: string) => Promise<boolean | null | undefined>
  /** Is `userId` the owner? Throws when it cannot tell. */
  isOwner: (userId: string) => Promise<boolean>
  /** Definitely offline right now. */
  offline: () => boolean
  /** Watch the stored choices; `onChange` fires when any may have changed. */
  watchChoices: (onChange: () => void) => () => void
  /** How long isOn waits for a fresh prefs pull before failing (ms). */
  freshTimeoutMs: number
}

export interface SyncSwitch extends SyncGate {
  /** A project_prefs pull for `userId` finished (ok = complete). */
  prefsPulled: (userId: string, ok: boolean) => void
  /** Choices may have changed elsewhere: require a new prefs pull. */
  markStale: () => void
}

export function createSyncSwitch(deps: SwitchDeps): SyncSwitch {
  // The user whose prefs were pulled since the last markStale (or whose pull
  // failed: then the local choice is the best there is).
  let freshFor: string | null = null
  let failedFor: string | null = null
  const listeners = new Set<() => void>()
  const waiters = new Set<() => void>()
  let unwatch: (() => void) | null = null

  function wake(): void {
    for (const w of [...waiters]) w()
  }
  function notify(): void {
    wake()
    for (const l of [...listeners]) l()
  }

  async function waitFresh(userId: string): Promise<void> {
    const deadline = Date.now() + deps.freshTimeoutMs
    while (!(freshFor === userId || failedFor === userId || deps.offline())) {
      const left = deadline - Date.now()
      if (left <= 0) throw new Error('sync switch: project prefs not pulled yet')
      await new Promise<void>((resolve) => {
        const done = () => {
          clearTimeout(timer)
          waiters.delete(done)
          resolve()
        }
        const timer = setTimeout(done, left)
        waiters.add(done)
      })
    }
  }

  return {
    async isOn(projectId, userId) {
      await waitFresh(userId)
      const stored = await deps.readChoice(projectId)
      if (typeof stored === 'boolean') return stored
      return effectiveSync(null, await deps.isOwner(userId)).on
    },
    subscribe(listener) {
      listeners.add(listener)
      unwatch ??= deps.watchChoices(notify)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && unwatch) {
          unwatch()
          unwatch = null
        }
      }
    },
    resumeAsUnion: (projectId) => cloudDeleteAllowed(projectId, true),
    prefsPulled(userId, ok) {
      if (ok) {
        freshFor = userId
        failedFor = null
      } else if (freshFor !== userId) failedFor = userId
      notify()
    },
    markStale() {
      freshFor = null
      failedFor = null
      // Waiters re-check: offline lets them through on the local choice.
      wake()
    },
  }
}

// --- The app's instance ----------------------------------------------------

const ownerChecks = new Map<string, Promise<boolean>>()

/** Cached owner answer, else the is_owner RPC (cached on success). Throws
 *  when neither can answer (never guesses "guest" for a maybe-owner). */
function isOwner(userId: string): Promise<boolean> {
  const cached = readCachedOwner(userId)
  if (cached !== undefined) return Promise.resolve(cached)
  let check = ownerChecks.get(userId)
  if (!check) {
    check = (async () => {
      if (!supabase) throw new Error('sync switch: no client')
      const res = await supabase.rpc('is_owner')
      if (res.error) throw new Error(`sync switch: is_owner failed: ${res.error.message}`)
      return resolveOwner(userId, res)
    })().finally(() => ownerChecks.delete(userId))
    ownerChecks.set(userId, check)
  }
  return check
}

/** Fires when any stored `sync` choice changes (Dexie live query). */
function watchChoices(onChange: () => void): () => void {
  let last: string | null = null
  const sub = liveQuery(async () =>
    (await db.projectPrefs.toArray())
      .map((p) => `${p.id}:${String(p.sync ?? null)}`)
      .sort()
      .join('|'),
  ).subscribe({
    next: (key) => {
      if (last !== null && key !== last) onChange()
      last = key
    },
    error: (err: unknown) => console.warn('sync switch: watching choices failed', err),
  })
  return () => sub.unsubscribe()
}

let installed: SyncSwitch | null = null

/** Register the switch with every engine. Call once at app start, before any
 *  engine starts (main.tsx). Idempotent. */
export function installSyncSwitch(): SyncSwitch {
  if (installed) return installed
  const sw = createSyncSwitch({
    readChoice: async (projectId) => (await db.projectPrefs.get(projectId))?.sync,
    isOwner,
    offline: () => typeof navigator !== 'undefined' && navigator.onLine === false,
    watchChoices,
    freshTimeoutMs: 10_000,
  })
  onPrefsPulled(sw.prefsPulled)
  if (typeof window !== 'undefined') {
    // Backgrounded (realtime may have dropped) or offline: changes made on
    // another device meanwhile are unknown until the next prefs pull.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') sw.markStale()
    })
    window.addEventListener('offline', () => sw.markStale())
  }
  setSyncGate(sw)
  installed = sw
  return sw
}

// --- Actions (UI) ------------------------------------------------------------

/** Turn sync on for `projectId` on this account. The engines notice (gate
 *  subscription) and sync now; after an "off", the first pull is a union. */
export function turnSyncOn(projectId: string): Promise<void> {
  return setSyncPref(projectId, true)
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Turn sync off for `projectId` on this account; local data stays. With
 *  `deleteCloud` (only where cloudDeleteAllowed), the cloud copy is deleted
 *  afterwards through the delete_my_cloud_copy RPC: only once the "off"
 *  choice reached the server, so the user's other devices stop first and
 *  never mirror the delete onto their local rows. Throws on failure (the
 *  choice stays off; the cloud copy is then simply kept). */
export async function turnSyncOff(
  projectId: string,
  engines: readonly CloudSync[],
  { deleteCloud }: { deleteCloud: boolean },
): Promise<void> {
  for (const e of engines) e.expectUnion()
  await setSyncPref(projectId, false)
  if (!deleteCloud) return
  if (!supabase) throw new Error('Sync is not configured in this build.')
  await flushPrefs()
  const unsent = await db.outbox
    .where('rowId')
    .equals(projectId)
    .filter((e) => e.table === 'project_prefs')
    .count()
  if (unsent > 0) {
    throw new Error(
      "Couldn't reach the server, so the cloud copy was kept. Sync is off; try deleting again when online.",
    )
  }
  // Give the user's other open devices a moment to receive the "off" choice
  // (realtime) before the deletes are broadcast.
  await sleep(1500)
  const { error } = await supabase.rpc('delete_my_cloud_copy', { project: projectId })
  if (error) throw new Error(error.message)
}

/** Joining a project by invite is asking for its shared data: turn sync on,
 *  unless this account already chose explicitly. */
export async function enableSyncOnJoin(projectId: string): Promise<void> {
  const stored = (await db.projectPrefs.get(projectId))?.sync
  if (typeof stored !== 'boolean') await setSyncPref(projectId, true)
}

// --- React --------------------------------------------------------------------

export interface SyncChoice {
  /** Effective state: this project syncs for this account. */
  on: boolean
  /** No explicit choice: the role default applies. */
  isDefault: boolean
  /** Still loading (owner or the stored choice unknown). */
  loading: boolean
}

/** Live sync choice for one project (stored choice, else the role default). */
export function useSyncChoice(projectId: string): SyncChoice {
  const owner = useOwner()
  const stored = useLiveQuery(async () => (await db.projectPrefs.get(projectId))?.sync ?? null, [projectId])
  const { on, isDefault } = effectiveSync(stored, owner === true)
  return { on, isDefault, loading: stored === undefined || owner === undefined }
}

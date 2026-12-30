import Dexie, { type Table } from 'dexie'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { db, type OutboxEntry, type OutboxMap, type OutboxPayload, type OutboxTable } from './db'
import { readJSON, readString, removeKey, writeJSON, writeString } from './safeStorage'
import { supabase } from './sync'

// Generic, table-config-driven local-first cloud sync.
//
// The UI only ever talks to Dexie. Every local mutation also appends to
// db.outbox (in the same transaction, via this engine's helpers). While signed
// in, an engine instance flushes its outbox entries to Supabase, pulls the
// remote tables as source of truth, and subscribes to realtime changes.
//
// One instance drives one project (links, habits, life…). Create
// it with createCloudSync(config); the project's *Sync.ts wrapper re-exports the
// returned helpers so the UI stays local-first and unchanged.
//
// The audited sync bugs are fixed here, once, for every project:
//   * Guest sign-in never wipes local data — a permanently-rejected push is
//     kept as a dead-lettered outbox tombstone that still shields its local row
//     from pull() deletion, instead of being silently dropped. The user can
//     Retry or Discard dead-letters explicitly (retryDead / discardDead).
//   * Errors are classified explicitly (unreachable/outage/auth → wait,
//     RLS/constraint → poison, other server errors → counted retry). Offline
//     edits, and edits made while Supabase is down or busy (408, 429, any 5xx
//     but a plain 500), are never dead-lettered, however many pile up (RV2).
//   * Flush and pull are mutually exclusive (one lock per engine), so a row
//     pushed mid-pull can never be deleted/clobbered by that pull's stale view.
//   * Realtime is last-writer-wins by updated_at and skips rows with pending
//     outbox entries.
//   * Malformed remote rows are skipped and counted, never crash a pull.
//   * Pull pages every table past PostgREST's 1000-row cap (keyset paging by
//     id, so a row deleted between pages can't shift another out of view) and
//     aborts if the session ended or changed user while its selects ran.
//   * Realtime events apply under the same lock, never inside a pull.
//   * An emptied cloud never empties the device (RV2): when a pull would drop
//     more than EMPTY_CLOUD_MIN rows of a table and the server holds next to
//     nothing of it (rows this device just pushed aside), the pull writes
//     nothing and the engine holds: no push, no pull result, until the user
//     keeps this device's rows (keepLocal: a union pull) or takes the server's
//     (acceptEmpty). It also ends by itself if the rows come back.
//   * Push is batched (MO29): consecutive outbox entries of one table and op
//     go out as one request (planRuns: <= 500 rows, a repeated row id or a
//     different column set ends the run). A batch refused as poison is split
//     in halves until the bad rows stand alone (F4); single rows then take
//     the per-row path, so every per-row rule above still holds.
//
// Sync switch (SY1): every engine except `alwaysOn` ones asks the registered
// SyncGate (src/lib/syncSwitch.ts: the user's per-project choice in
// project_prefs, default by role) before every flush, pull and realtime event.
// Off = no push, no pull, no realtime channel; local rows and outbox entries
// stay exactly as they are (nothing is dead-lettered or dropped). While off,
// the engine remembers (per device) that its local rows may be missing from
// the server; the first pull after it is on again is a UNION: local rows the
// server lacks, or holds older (by updated_at), are queued and pushed instead
// of being deleted or overwritten. Only where the cloud copy can have been
// deleted while off (SyncGate.resumeAsUnion: Learning and the owner-only
// projects); a shared project resumes with a normal pull, so rows other
// members deleted meanwhile are not resurrected. A gate that cannot answer
// (error, choices not fresh yet) counts as off for that attempt but is not
// remembered as "was off". Without a registered gate (unit tests of single
// engines) every engine is on, as before SY1.

/** Remote tables whose outbox payload is exactly L. Falls back to every table
 *  for a row type not in OutboxMap yet (a freshly generated scaffold before its
 *  db.ts edit — see docs/NEW_PROJECT.md), so scaffolds still compile. */
type RemoteMatching<L> = {
  [K in OutboxTable]: [L] extends [OutboxMap[K]] ? ([OutboxMap[K]] extends [L] ? K : never) : never
}[OutboxTable]
type RemoteFor<L> = [RemoteMatching<L>] extends [never] ? OutboxTable : RemoteMatching<L>

/** One local table ↔ one remote table, with row mappers. */
export interface TableSync<L extends { id: string } = { id: string }, R = unknown> {
  /** Remote (Supabase) table name; also the outbox discriminator. Must be the
   *  OutboxMap key whose row type is L. */
  remote: RemoteFor<L>
  /** The local Dexie table. Lazily resolved so db is fully constructed first.
   *  (Insert type is erased to unknown — EntityTable's InsertType, with its
   *  optional id, isn't assignable to L across the generic boundary; the
   *  engine only ever puts whole L rows.) */
  table: () => Table<L, string, unknown>
  // The three mappers are methods, not function properties: method parameters
  // are checked bivariantly, so every TableSync<Todo, TodoRow> stays assignable
  // to the erased AnyTableSync below (L = { id: string }, R = unknown).
  /** Local row → remote row. */
  toRow(local: L): R
  /** Remote row → local row. */
  fromRow(row: R): L
  /** Explicit column list for pull selects (never select('*') — keeps secret
   *  or capability columns out of the client, like an invite token). */
  columns: string
  /** Subscribe to realtime changes on this table. */
  realtime?: boolean
  /** Extract the row's updated_at (ms) for last-writer-wins. Omit for
   *  insert/delete-only tables that have no updated_at column. */
  updatedAt?(local: L): number
  /** A unique violation (23505) on push means another device already created
   *  the same logical row (e.g. one habit check per habit and day): drop the
   *  outbox entry as delivered instead of dead-lettering it. The next pull
   *  brings the server's copy and removes the local duplicate. */
  uniqueViolationIsDone?: boolean
  /** false = ignore realtime DELETE events (default: apply them). For tables
   *  whose `id` is only unique PER USER (project_prefs: id = project id, primary
   *  key (user_id, id)). Realtime does not apply RLS to deletes, so every
   *  subscriber gets every DELETE with just the old primary key: another
   *  user's row going away (e.g. an account deleted, FK cascade) would delete
   *  OUR row of the same id. Such tables never delete from the client; the
   *  next pull reconciles any real removal.
   *  'own' = apply a DELETE only when its old primary key carries the signed-in
   *  user's `user_id` (tables keyed (user_id, id) whose client DOES delete,
   *  e.g. the learning_* tables: the default replica identity sends the whole
   *  primary key, user_id included). An event without user_id is ignored. */
  realtimeDeletes?: boolean | 'own'
}

// Erased variant for heterogeneous config lists (each entry keeps its own L/R
// internally; the engine only relies on rows having an `id`): TableSync with
// L = { id: string } and R = unknown. Spelled as a Pick (a mapped type) so the
// compiler checks a TableSync<Todo, TodoRow> against it member by member; as
// the plain TableSync<{ id: string }, unknown> it would compare by the
// variance measured for L, which the conditional RemoteFor<L> makes invariant.
export type AnyTableSync = Pick<TableSync, keyof TableSync>

export interface SyncConfig {
  /** Project id (matches src/lib/projects.ts and is_member('<id>')). */
  projectId: string
  tables: AnyTableSync[]
  /** Runs inside the engine lock after every complete pull (e.g. a local
   *  dedupe). Must only touch Dexie; an error is logged, never fatal. */
  afterPull?: () => Promise<void>
  /** Runs inside the engine lock with the signed-in user's id before every
   *  flush and every pull, before anything is pushed or read. For per-user
   *  tables whose local rows belong to whoever last synced on this device
   *  (learningSync.ts: a different account clears them first, so the previous
   *  user's rows are never pushed as the new user's). A throw aborts that
   *  flush or pull (nothing pushed, nothing deleted). */
  beforeSync?: (userId: string) => Promise<void>
  /** An empty answer is normal for this engine: no question before dropping
   *  local rows (Learning: per-user rows, cleared on an account change). */
  trustEmpty?: boolean
  /** Never asks the sync switch: always syncs while signed in. Only for the
   *  engine that carries the switch itself (projectPrefsSync.ts). */
  alwaysOn?: boolean
  /** Called after every pull that asked the server (ok = it completed), not
   *  when signed out, offline or switched off. projectPrefsSync uses it to
   *  tell the switch that the user's choices are fresh. */
  onPullDone?: (userId: string, ok: boolean) => void
}

/** The per-user, per-project sync switch the engines ask (SY1). Registered
 *  once by src/lib/syncSwitch.ts; see the header comment. */
export interface SyncGate {
  /** May `projectId` sync for `userId` right now? */
  isOn: (projectId: string, userId: string) => Promise<boolean>
  /** Called whenever an answer of isOn may have changed. Returns unsubscribe. */
  subscribe: (listener: () => void) => () => void
  /** Whether the first pull after `projectId` was off must be a union (its
   *  cloud copy may have been deleted meanwhile). Omitted = always. */
  resumeAsUnion?: (projectId: string) => boolean
}

let syncGate: SyncGate | null = null

/** Register the sync switch (null = every engine on, the pre-SY1 behaviour). */
export function setSyncGate(gate: SyncGate | null): void {
  syncGate = gate
}

/** Live, observable sync state for one engine instance (one project). */
export interface SyncStatus {
  /** Live outbox entries for this project's tables not yet pushed. */
  pending: number
  /** Dead-lettered entries — permanently rejected, kept local-only. */
  dead: number
  /** ms epoch of the last successful flush + pull cycle, or null. */
  lastSyncedAt: number | null
  /** Human-readable last error (dead-letter), or null when all is well. */
  lastError: string | null
  /** True while a flush is in progress. */
  syncing: boolean
  /** Remote rows the last pull skipped because they were malformed. */
  skipped: number
  /** Live entries the server answered with a transient error (a 500) and
   *  that are being retried: not dead, but not getting through either. */
  retrying: number
  /** The last pull while signed in and online failed, so local data may be
   *  stale. Cleared by the next complete pull. */
  pullFailed: boolean
  /** The sync switch is off for this project: nothing is sent or fetched,
   *  pending changes simply wait on this device (not a problem to report). */
  localOnly: boolean
  /** Rows of this device the server unexpectedly no longer has (an emptied
   *  cloud): sync is on hold until the user chooses. 0 = all well. */
  emptyCloud: number
}

/** A local-only child delete that rides along a parent's cascade delete: every
 *  row of `remote`'s local table whose `key` field equals the parent id. */
export type CascadeChild = {
  [C in OutboxTable]: { remote: C; key: keyof OutboxMap[C] & string }
}[OutboxTable]

/** One local table an engine syncs, as seen from outside (backup restore). */
export interface SyncedLocalTable {
  /** Dexie table name (db.<name>). */
  name: string
  /** Its remote table / outbox discriminator. */
  remote: OutboxTable
  /** Its updated_at (ms) for last-writer-wins, when the table has one. */
  updatedAt?: ((row: never) => number) | undefined
}

export interface CloudSync {
  /** The project id this engine syncs (the sync switch's key). */
  projectId: string
  /** Ignores the sync switch (see SyncConfig.alwaysOn). */
  alwaysOn: boolean
  /** The next pull is a union (see the header): called by the "turn sync
   *  off" flow, so a cloud copy deleted right after never costs local rows. */
  expectUnion: () => void
  /** Emptied cloud (status.emptyCloud), "keep": push this device's rows back. */
  keepLocal: () => Promise<void>
  /** Emptied cloud, "accept": drop the rows the server no longer has. */
  acceptEmpty: () => Promise<void>
  /** Push this project's queued mutations. No-op when signed out/offline. */
  flush: () => Promise<void>
  /** Guarded flush + pull cycle. */
  syncNow: () => Promise<void>
  /** Start syncing (call when a session exists). Returns a stop function. */
  start: () => () => void
  /** Write a local upsert + queue it, in one transaction. */
  upsert: <K extends OutboxTable>(remote: K, row: NoInfer<OutboxMap[K]>) => Promise<void>
  /** Write many local upserts + queue them, in one transaction. */
  upsertMany: <K extends OutboxTable>(remote: K, rows: NoInfer<OutboxMap[K]>[]) => Promise<void>
  /** Delete a local row + queue the delete, in one transaction. */
  remove: (remote: OutboxTable, id: string) => Promise<void>
  /** Delete many local rows + queue their deletes, in one transaction. */
  removeMany: (remote: OutboxTable, ids: string[]) => Promise<void>
  /** Delete a parent row whose server-side FK is `on delete cascade`: ONE
   *  outbox tombstone for the parent, plus a local-only delete of its children
   *  (the server removes those itself), all in one transaction. */
  removeCascade: (remote: OutboxTable, id: string, children: CascadeChild[]) => Promise<void>
  /** Requeue every dead-lettered entry of this project (user tapped Retry).
   *  Each row is requeued ONCE, carrying its current local state. */
  retryDead: () => Promise<void>
  /** Drop every dead-lettered entry of this project (user tapped Discard):
   *  the rows lose their shield, so the next pull replaces them with the
   *  server's version (or removes them if the server has none). */
  discardDead: () => Promise<void>
  /** The local tables this engine syncs, in config order (parents before
   *  children, so queueing them in this order respects foreign keys). */
  localTables: () => SyncedLocalTable[]
  /** The table configs as given (mappers included): for the contract test. */
  tables: readonly AnyTableSync[]
  /** Current status snapshot (stable identity until it changes). */
  getStatus: () => SyncStatus
  /** Subscribe to status changes. Returns an unsubscribe function.
   *  Shaped for React's useSyncExternalStore (see useSyncStatus.ts). */
  subscribe: (listener: () => void) => () => void
}

// After this many SERVER-ANSWERED failures a retryable error is treated as
// poison and dead-lettered, so a permanently-broken entry can never block the
// queue forever (and its row stays shielded from pull deletion).
const MAX_TRIES = 8

/** A stored hold (see EMPTY_CLOUD_MIN), or null for anything else. */
function sanitizeHold(raw: unknown): { rows: number; pushed: string[] } | null {
  const h = raw as { rows?: unknown; pushed?: unknown } | null
  if (typeof h !== 'object' || h === null || typeof h.rows !== 'number' || h.rows <= 0) return null
  const pushed = Array.isArray(h.pushed) ? h.pushed.filter((k): k is string => typeof k === 'string') : []
  return { rows: h.rows, pushed }
}

/** An emptied cloud is suspected only when a pull would drop more rows of one
 *  table than this… */
export const EMPTY_CLOUD_MIN = 20
/** …and the server holds at most one row per this many dropped. Not strictly
 *  zero: another device may have pushed an edit or two since. */
const EMPTY_CLOUD_RATIO = 20

// Page size for pull selects. Must not exceed PostgREST's max_rows
// (supabase/config.toml, 1000): a page shorter than this ends the table.
const PULL_PAGE = 1000

/** A push the server (or the transport) refused. `status` 0 = no response. */
class PushError extends Error {
  code: string
  status: number
  constructor(err: { message?: string; code?: string }, status: number) {
    super(err.message ?? 'push failed')
    this.code = typeof err.code === 'string' ? err.code : ''
    this.status = status
  }
}

type ErrorClass =
  /** No server answer (offline, DNS, timeout), or the service is down or busy
   *  (408, 429, 5xx but 500): stop, don't count a try. */
  | 'unreachable'
  /** Missing/expired JWT: fixed by re-auth, never poison, don't count. */
  | 'auth'
  /** The server will never accept it: dead-letter now. */
  | 'poison'
  /** Anything else: count a try, dead-letter at MAX_TRIES. */
  | 'retry'

/** Classify a push error. Only errors the server actually answered (a
 *  PostgREST code or an HTTP status) may ever count towards the cap. */
function classify(err: unknown): ErrorClass {
  // Not a PushError: a local exception (e.g. a mapper bug). Deterministic, so
  // it counts — it must not block the queue forever.
  if (!(err instanceof PushError)) return 'retry'
  const { code, status } = err
  // supabase-js maps every fetch failure to status 0 with an empty code.
  if (status === 0 && code === '') return 'unreachable'
  // True denials that a retry can never fix:
  //   42501 = RLS / insufficient privilege (guest pushing data she can't write)
  //   23xxx = integrity constraint (unique, FK, not-null, check) violations
  //   22xxx = data exception (bad date/uuid/number format, value too long…)
  //   42703 / PGRST204 = column the server doesn't have (client ahead of the
  //   schema): only a migration fixes it, retrying 8x just delays the signal
  if (code === '42501') return 'poison'
  if (code.startsWith('23')) return 'poison'
  if (code.startsWith('22')) return 'poison'
  if (code === '42703' || code === 'PGRST204') return 'poison'
  // Supabase down, restarting or rate limiting: nothing to do with this row.
  // A plain 500 stays a counted retry: a row that always fails with it would
  // block the ordered queue forever.
  if (status === 408 || status === 429 || status > 500) return 'unreachable'
  // PGRST30x = JWT missing/expired/invalid; 401 without a code is the same.
  if (code.startsWith('PGRST30') || (status === 401 && code === '')) return 'auth'
  return 'retry'
}

/** navigator.onLine === false is a reliable "definitely offline" (true is not
 *  a reliable "online" — that case is handled by 'unreachable' above). */
function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

/** Run side effects (count refresh, flush) OUTSIDE any Dexie transaction the
 *  caller may be in — e.g. a wrapper that nests engine.upsert inside its own
 *  db.transaction. Their reads then queue behind that transaction's commit
 *  instead of reusing it after it has finished. */
function detached(fn: () => void): void {
  Dexie.ignoreTransaction(fn)
}

/** Outbox shield key: a row is shielded per (remote table, id), never by id alone. */
function shieldKey(table: OutboxTable, rowId: string): string {
  return `${table}\u0000${rowId}`
}

/** Most rows in one batched push request. */
export const BATCH_MAX_ROWS = 500
/** Rough cap on one batched upsert body (JSON characters). */
export const BATCH_MAX_BODY = 512 * 1024
/** Cap on the ids of one batched delete (they go in the URL). */
export const BATCH_MAX_URL_IDS = 4000

/** A run of outbox entries pushed as one request. `rows` (upserts only) are
 *  the mapped remote rows, one per entry, without undefined-valued keys. */
export interface PlannedRun {
  op: 'upsert' | 'delete'
  entries: OutboxEntry[]
  rows: Record<string, unknown>[]
}

/** The keys a row sends (undefined values are dropped by JSON, so a single
 *  upsert never names them): a run only joins rows that send the same ones. */
function rowShape(row: Record<string, unknown>): string {
  return Object.keys(row)
    .filter((k) => row[k] !== undefined)
    .sort()
    .join('\u0000')
}

function stripUndefined(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) if (v !== undefined) out[k] = v
  return out
}

/** Split outbox entries (already in seq order, already filtered to the ones to
 *  push) into runs that can each go out as one request, without changing the
 *  per-row order. A run ends when the table or op changes, when a rowId
 *  repeats (Postgres refuses a multi-row upsert touching one key twice, and
 *  the later write must land after the earlier one), when an upsert's row
 *  sends different columns than the run's (so no column is ever defaulted or
 *  nulled), or at the caps (BATCH_MAX_ROWS, BATCH_MAX_BODY, BATCH_MAX_URL_IDS).
 *  An entry that cannot batch (an upsert whose row `toRow` gives null, an
 *  upsert without payload, an id that would need escaping in the URL) is a
 *  run of its own. Pure: exported for tests. */
export function planRuns(
  entries: OutboxEntry[],
  toRow: (entry: OutboxEntry) => Record<string, unknown> | null,
): PlannedRun[] {
  const runs: PlannedRun[] = []
  let cur: PlannedRun | null = null
  let ids = new Set<string>()
  let shape = ''
  let size = 0
  const close = () => {
    if (cur) runs.push(cur)
    cur = null
  }
  for (const entry of entries) {
    let row: Record<string, unknown> | null = null
    let solo = false
    let cost = 0
    let entryShape = ''
    if (entry.op === 'upsert') {
      row = entry.payload ? toRow(entry) : null
      if (row) {
        row = stripUndefined(row)
        entryShape = rowShape(row)
        try {
          cost = JSON.stringify(row).length + 1
        } catch {
          // Not serializable (a mapper bug): alone, so the per-entry path counts it.
          row = null
        }
      }
      if (!row) solo = true
    } else {
      // A quote or backslash would need escaping inside in.(…): never batch it.
      solo = /["\\]/.test(entry.rowId)
      cost = entry.rowId.length + 3
    }
    const fits =
      cur !== null &&
      !solo &&
      cur.entries[0]!.table === entry.table &&
      cur.op === entry.op &&
      !ids.has(entry.rowId) &&
      cur.entries.length < BATCH_MAX_ROWS &&
      (entry.op === 'upsert' ? shape === entryShape && size + cost <= BATCH_MAX_BODY : size + cost <= BATCH_MAX_URL_IDS)
    if (!fits) {
      close()
      cur = { op: entry.op, entries: [], rows: [] }
      ids = new Set()
      shape = entryShape
      size = 0
    }
    const run = cur!
    run.entries.push(entry)
    if (row) run.rows.push(row)
    ids.add(entry.rowId)
    size += cost
    if (solo) close()
  }
  close()
  return runs
}

export function createCloudSync(config: SyncConfig): CloudSync {
  const byRemote = new Map<OutboxTable, AnyTableSync>(config.tables.map((t) => [t.remote as OutboxTable, t]))
  const remotes = new Set<OutboxTable>(byRemote.keys())

  function tableFor(remote: OutboxTable): AnyTableSync {
    const tc = byRemote.get(remote)
    if (!tc) throw new Error(`cloudSync(${config.projectId}): unknown table ${remote}`)
    return tc
  }

  let channels: RealtimeChannel[] = []
  let running = false

  // --- One lock per engine: flush passes and pulls never overlap ------------
  // Why this makes pull() safe: pull reads its outbox shield inside the same
  // lock that covers its remote select. So no outbox entry can be pushed AND
  // deleted between the select and the shield read — every local change is
  // either (a) already on the server before the select was issued (so the
  // select sees it) or (b) still in the outbox when the shield is read (so the
  // row is neither overwritten nor deleted). Mutations committed after the
  // pull's Dexie transaction are serialized after it by IndexedDB and win.
  let lock: Promise<unknown> = Promise.resolve()
  function exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = lock.then(fn, fn)
    lock = run.catch(() => {})
    return run
  }

  let flushing = false // a flush holds the lock right now
  let flushQueued: Promise<void> | null = null // a flush waits for the lock
  // Set when flush() is called while a flush runs; triggers one more pass.
  let rerun = false

  // --- Observable status ----------------------------------------------------
  let status: SyncStatus = {
    pending: 0,
    dead: 0,
    lastSyncedAt: null,
    lastError: null,
    syncing: false,
    skipped: 0,
    retrying: 0,
    pullFailed: false,
    localOnly: false,
    emptyCloud: 0,
  }
  const listeners = new Set<() => void>()

  function setStatus(patch: Partial<SyncStatus>): void {
    const next = { ...status, ...patch }
    // Skip the emit when nothing actually changed (avoids render churn).
    if ((Object.keys(next) as (keyof SyncStatus)[]).every((k) => next[k] === status[k])) {
      return
    }
    status = next
    for (const l of listeners) l()
  }

  function deadMessage(n: number): string {
    return n === 1
      ? '1 modifica rifiutata dal server e tenuta solo su questo dispositivo'
      : `${n} modifiche rifiutate dal server e tenute solo su questo dispositivo`
  }

  // Recount live/dead outbox entries for this project's tables and derive the
  // error line from the dead-letter count: it persists exactly as long as a
  // dead-letter exists (until the user retries or discards it).
  async function refreshCounts(): Promise<void> {
    let pending = 0
    let dead = 0
    let retrying = 0
    // Badge count is best-effort: a closed db mid-flight must not reject.
    const rows = await db.outbox.toArray().catch(() => null)
    if (!rows) return
    for (const e of rows) {
      if (!remotes.has(e.table)) continue
      if (e.dead) dead++
      else {
        pending++
        if ((e.tries ?? 0) > 0) retrying++
      }
    }
    setStatus({ pending, dead, retrying, lastError: dead > 0 ? deadMessage(dead) : null })
  }

  /** The signed-in user's id, or null when signed out. */
  async function sessionUserId(): Promise<string | null> {
    if (!supabase) return null
    const { data } = await supabase.auth.getSession()
    return data.session?.user.id ?? null
  }

  // --- Sync switch ------------------------------------------------------------
  // "Local rows may be missing from the server": set whenever the switch is
  // seen off, cleared by the union pull that follows. Per device and per
  // engine (several engines share the 'events' switch). localStorage keeps it
  // across reloads; the in-memory copy covers blocked storage (and tests).
  const seedKey = `dashboard.sync-seed.${config.projectId}.${config.tables[0]?.remote ?? ''}`
  let seedMem: boolean | null = null
  function seedPending(): boolean {
    return seedMem ?? readString(seedKey) === '1'
  }
  function setSeed(on: boolean): void {
    if (seedMem === on) return
    seedMem = on
    writeString(seedKey, on ? '1' : '0')
  }

  // --- Emptied cloud (RV2) ----------------------------------------------------
  // `pushed`: rows sent since the last complete pull. They are back on the
  // server because of us, so they don't prove its data is still there. Stored
  // with the hold, so a reload doesn't mistake them for a healthy server.
  const holdKey = `dashboard.sync-empty.${config.projectId}.${config.tables[0]?.remote ?? ''}`
  const storedHold = readJSON<{ rows: number; pushed: string[] } | null>(holdKey, sanitizeHold, null)
  let held = storedHold !== null
  const pushed = new Set<string>(storedHold?.pushed ?? [])
  let acceptOnce = false
  if (storedHold) status = { ...status, emptyCloud: storedHold.rows }

  function setHold(rows: number): void {
    held = rows > 0
    if (held) writeJSON(holdKey, { rows, pushed: [...pushed] })
    else {
      pushed.clear()
      removeKey(holdKey)
    }
    setStatus({ emptyCloud: rows })
  }
  function markPushed(entries: readonly OutboxEntry[]): void {
    for (const e of entries) pushed.add(shieldKey(e.table, e.rowId))
  }

  async function keepLocal(): Promise<void> {
    setSeed(true)
    setHold(0)
    await syncNow()
  }

  async function acceptEmpty(): Promise<void> {
    acceptOnce = true
    await syncNow()
  }

  /** Ask the switch whether this project may sync for `userId` now. Fails
   *  closed (an error = off: nothing sent, nothing lost). */
  async function gateOpen(userId: string): Promise<boolean> {
    const gate = syncGate
    if (config.alwaysOn || !gate) {
      setStatus({ localOnly: false })
      return true
    }
    let on: boolean
    try {
      on = await gate.isOn(config.projectId, userId)
    } catch (err) {
      // Unknown (choices not fresh yet, owner check failed…): closed for this
      // attempt, but not remembered as "was off" and not shown as off.
      console.warn(`cloudSync(${config.projectId}): sync switch failed`, err)
      return false
    }
    if (!on && (gate.resumeAsUnion?.(config.projectId) ?? true)) setSeed(true)
    setStatus({ localOnly: !on })
    return on
  }

  async function pushEntry(entry: OutboxEntry): Promise<void> {
    if (!supabase) return
    const tc = byRemote.get(entry.table)
    if (!tc) return
    if (entry.op === 'upsert' && entry.payload) {
      // The erased config only knows toRow returns some row; it is this table's
      // own row type (the entry's table picked the config), which the client's
      // union of every table's Insert type cannot be told, hence `never`.
      const row = tc.toRow(entry.payload) as never
      const { error, status: http } = await supabase.from(entry.table).upsert(row)
      if (error) throw new PushError(error, http)
    } else if (entry.op === 'delete') {
      const { error, status: http } = await supabase.from(entry.table).delete().eq('id', entry.rowId)
      if (error) throw new PushError(error, http)
    }
  }

  /** One row-level try of `entry`, with the per-entry error handling: a
   *  23505 on a uniqueViolationIsDone table counts as delivered, poison and
   *  the MAX_TRIES cap dead-letter it, unreachable/auth and a counted
   *  transient error stop the pass. Returns false when the pass must stop. */
  async function flushEntry(entry: OutboxEntry): Promise<boolean> {
    try {
      await pushEntry(entry)
    } catch (err) {
      // Same logical row already on the server (see uniqueViolationIsDone).
      if (err instanceof PushError && err.code === '23505' && byRemote.get(entry.table)?.uniqueViolationIsDone) {
        await db.outbox.delete(entry.seq!)
        return true
      }
      const kind = classify(err)
      // No server answer / needs re-auth: stop WITHOUT counting a try, so
      // any number of offline edits can queue up and none is ever falsely
      // dead-lettered. Order is preserved; retried on the next trigger.
      if (kind === 'unreachable' || kind === 'auth') return false
      const tries = (entry.tries ?? 0) + 1
      if (kind === 'poison' || tries >= MAX_TRIES) {
        // Dead-letter: keep the entry (never drop it) so its rowId still
        // shields the local row from pull() deletion. Local data survives.
        await db.outbox.update(entry.seq!, { dead: 1, tries })
        // Surface the rejection — otherwise the failure is invisible.
        await refreshCounts()
        return true
      }
      // Server answered with a transient error (e.g. a 500): count it and
      // stop, preserving per-row order.
      await db.outbox.update(entry.seq!, { tries })
      await refreshCounts()
      return false
    }
    markPushed([entry])
    await db.outbox.delete(entry.seq!)
    return true
  }

  /** Push a run of ≥ 2 entries (same table, same op, distinct rowIds) as ONE
   *  request: upsert(rows[]) or delete().in('id', ids). One statement on the
   *  server, so it is all or nothing; per-row triggers (ignore_stale_update)
   *  and RLS still apply to every row. */
  async function pushRun(run: PlannedRun): Promise<void> {
    if (!supabase) return
    const table = run.entries[0]!.table
    if (run.op === 'upsert') {
      // Every row has the same keys (see planRuns), so the `columns` list
      // supabase-js derives for an array is exactly each row's own columns:
      // the statement is the same as N single upserts, nothing defaulted or nulled.
      const { error, status: http } = await supabase.from(table).upsert(run.rows as never[])
      if (error) throw new PushError(error, http)
    } else {
      const ids = run.entries.map((e) => e.rowId)
      const { error, status: http } = await supabase.from(table).delete().in('id', ids)
      if (error) throw new PushError(error, http)
    }
  }

  /** Split this pass's entries into runs (see planRuns), with this engine's
   *  mappers; an upsert whose mapper throws goes alone (the per-entry path
   *  then counts the failure as before). */
  function runsOf(entries: OutboxEntry[]): PlannedRun[] {
    return planRuns(entries, (e) => {
      const tc = byRemote.get(e.table)
      if (!tc || !e.payload) return null
      try {
        return tc.toRow(e.payload) as Record<string, unknown>
      } catch {
        return null
      }
    })
  }

  /** One ordered pass over the outbox. Returns false if it stopped on a
   *  failure that must wait for a trigger (so the caller must not spin).
   *
   *  Consecutive live entries of this project with the same table and op go
   *  out as one request (planRuns: capped, a repeated rowId ends the run).
   *  Entries of other projects and dead-letters are skipped WITHOUT ending a
   *  run: other engines flush their own entries on their own schedule (there
   *  was never an order across projects), and a dead entry was skipped before
   *  batching too, so the live entries around it keep the same relative order.
   *  If a batch fails: unreachable/auth stops the pass (nothing counted, as
   *  for one entry); poison bisects the run (bisectRun) down to single rows;
   *  a transient error replays it entry by entry. Either way 23505-as-done,
   *  dead-lettering and tries behave exactly as before, per row. */
  async function flushPass(): Promise<boolean> {
    const entries = (await db.outbox.orderBy('seq').toArray()).filter((e) => remotes.has(e.table) && !e.dead)
    for (const run of runsOf(entries)) {
      if (run.entries.length > 1) {
        let batchErr: unknown = null
        try {
          await pushRun(run)
        } catch (err) {
          batchErr = err
        }
        if (batchErr === null) {
          markPushed(run.entries)
          await db.outbox.bulkDelete(run.entries.map((e) => e.seq!))
          await refreshCounts()
          continue
        }
        const kind = classify(batchErr)
        if (kind === 'unreachable' || kind === 'auth') return false
        // Refused for good (RLS, constraint, bad data: some row in it is
        // poison): find it by halves (F4) instead of 1 request per row.
        if (kind === 'poison') {
          if (!(await bisectRun(run))) return false
          continue
        }
        // Transient (e.g. a 500): fall through to the per-entry path, which
        // counts one try on the first row and stops, as before.
      }
      for (const entry of run.entries) {
        if (!(await flushEntry(entry))) return false
      }
    }
    return true
  }

  /** A run the server refused as poison: push each half as its own batch;
   *  a half that goes through is done, a refused half is split again, down
   *  to single entries, which take the per-entry path (flushEntry: 23505 as
   *  done, dead-letter, tries). Halves go in order, left first. A poison row
   *  among n costs about 2·log2(n) requests instead of n. Returns false when
   *  the pass must stop (unreachable/auth, or a transient error). */
  async function bisectRun(run: PlannedRun): Promise<boolean> {
    if (run.entries.length < 2) {
      const only = run.entries[0]
      return only ? flushEntry(only) : true
    }
    const mid = Math.ceil(run.entries.length / 2)
    for (const half of [0, 1]) {
      const sub: PlannedRun = {
        op: run.op,
        entries: half === 0 ? run.entries.slice(0, mid) : run.entries.slice(mid),
        rows: run.op === 'upsert' ? (half === 0 ? run.rows.slice(0, mid) : run.rows.slice(mid)) : [],
      }
      if (sub.entries.length === 1) {
        if (!(await flushEntry(sub.entries[0]!))) return false
        continue
      }
      try {
        await pushRun(sub)
      } catch (err) {
        const kind = classify(err)
        if (kind === 'unreachable' || kind === 'auth') return false
        if (kind === 'poison') {
          if (!(await bisectRun(sub))) return false
          continue
        }
        // Transient on a half: the per-entry path counts it on its first row.
        for (const entry of sub.entries) if (!(await flushEntry(entry))) return false
        continue
      }
      markPushed(sub.entries)
      await db.outbox.bulkDelete(sub.entries.map((e) => e.seq!))
      await refreshCounts()
    }
    return true
  }

  function flush(): Promise<void> {
    if (!supabase) return Promise.resolve()
    // Reflect a just-enqueued mutation even when signed out (pending count).
    void refreshCounts()
    // Definitely offline: don't even try; 'online' triggers the next attempt.
    if (isOffline()) return Promise.resolve()
    // A flush is already running: ask it for one more pass so entries queued
    // after it read the outbox go out now, not on the next online/visibility
    // trigger. Never run two passes concurrently — that pushes entries twice
    // and can land an upsert after its delete (resurrecting the row).
    if (flushing) {
      rerun = true
      return Promise.resolve()
    }
    // One is already waiting for the lock: it reads the outbox when it runs,
    // so it will include this entry too.
    if (flushQueued) return flushQueued
    const run = exclusive(async () => {
      flushQueued = null
      flushing = true
      try {
        const userId = await sessionUserId()
        if (!userId) return
        // Switched off: the outbox waits, untouched (never dead-lettered).
        if (!(await gateOpen(userId))) return
        // Emptied cloud, waiting for the user's choice: the outbox waits too.
        if (held) return
        if (config.beforeSync) {
          try {
            await config.beforeSync(userId)
          } catch (err) {
            console.warn(`cloudSync(${config.projectId}): beforeSync failed`, err)
            return
          }
        }
        setStatus({ syncing: true })
        do {
          rerun = false
          // Stopped on a failure that must wait: don't spin.
          if (!(await flushPass())) break
        } while (rerun)
      } finally {
        flushing = false
        rerun = false
        setStatus({ syncing: false })
        await refreshCounts()
      }
    })
    flushQueued = run
    return run
  }

  /** Map one remote row, or null if it's malformed (never throws). */
  function mapRow(tc: AnyTableSync, raw: unknown): { id: string } | null {
    if (!raw || typeof raw !== 'object') return null
    if (typeof (raw as { id?: unknown }).id !== 'string') return null
    try {
      const row = tc.fromRow(raw) as { id?: unknown } | null
      if (!row || typeof row !== 'object' || row.id !== (raw as { id: string }).id) return null
      return row as { id: string }
    } catch {
      return null
    }
  }

  /** Every row of one remote table, fetched in pages of PULL_PAGE ordered by
   *  id (PostgREST silently caps a select at max_rows = 1000, so an unpaged
   *  select would look like "the server lost every row past 1000" and pull
   *  would delete them locally). Keyset paging (id > last id seen), not
   *  offsets: a row deleted between two pages would shift the next page by
   *  one and skip a row that still exists. null if ANY page fails: the caller
   *  must then abort, never act on a partial view. */
  async function selectAll(tc: AnyTableSync): Promise<unknown[] | null> {
    const all: unknown[] = []
    let lastId: string | null = null
    for (;;) {
      const base = supabase!.from(tc.remote).select(tc.columns)
      const page: { data: unknown; error: unknown } = await (lastId === null ? base : base.gt('id', lastId))
        .order('id')
        .limit(PULL_PAGE)
      const data = page.data
      if (page.error || !Array.isArray(data)) return null
      for (const raw of data as unknown[]) all.push(raw)
      if (data.length < PULL_PAGE) return all
      const last: unknown = (data[data.length - 1] as { id?: unknown } | null)?.id
      // No usable id to continue from: refuse a view we can't complete.
      if (typeof last !== 'string') return null
      lastId = last
    }
  }

  /** The last pull queued rows to push back (a union), or ended a hold that
   *  kept the outbox waiting: flush again. */
  let flushAfterPull = false

  function pull(): Promise<boolean> {
    return exclusive(async () => {
      flushAfterPull = false
      if (!supabase || isOffline()) return false
      // Signed out, RLS answers every select with zero rows — treating that
      // as "the server has nothing" would wipe local data. Never pull then.
      const userId = await sessionUserId()
      if (!userId) return false
      if (!(await gateOpen(userId))) return false
      if (config.beforeSync) {
        try {
          await config.beforeSync(userId)
        } catch (err) {
          console.warn(`cloudSync(${config.projectId}): beforeSync failed`, err)
          return false
        }
      }
      const results = await Promise.all(config.tables.map((t) => selectAll(t).catch(() => null)))
      // If any table (or any page of it) errored, abort the whole pull — never
      // partial-delete based on an incomplete remote view.
      if (results.some((r) => r === null)) {
        setStatus({ pullFailed: true })
        config.onPullDone?.(userId, false)
        return false
      }
      // The session may have ended or switched user while the selects were in
      // flight (sign-out mid-pull): the rows then belong to another view of
      // RLS, possibly empty. Abort without touching Dexie.
      if ((await sessionUserId()) !== userId) return false

      // First pull after the switch was off: a union, so rows made (or kept)
      // on this device while off are pushed, never deleted by this pull.
      const union = seedPending()
      let queued = 0
      let skipped = 0
      let missing = 0
      const mayAsk = !union && !acceptOnce && !config.trustEmpty && !config.alwaysOn
      const dexieTables = config.tables.map((t) => t.table())
      await db.transaction('rw', [...dexieTables, db.outbox], async () => {
        // Rows with any pending or dead-lettered outbox entry are "ours":
        // remote must not overwrite or delete them. Keyed by (table, rowId):
        // ids repeat across tables (event_marks/event_interest share the
        // event id, learning tables share course:module:item ids), and a
        // queued row of one table must not freeze its twin in another.
        const pending = new Set(
          (await db.outbox.toArray()).filter((e) => remotes.has(e.table)).map((e) => shieldKey(e.table, e.rowId)),
        )
        // Read every table first: one that looks emptied stops the whole pull
        // before anything is written.
        const plans: { tc: AnyTableSync; incoming: { id: string }[]; gone: string[] }[] = []
        for (let i = 0; i < config.tables.length; i++) {
          const tc = config.tables[i]
          const result = results[i]
          if (!tc || !result) continue
          const rows: { id: string }[] = []
          // Every id the server reported, malformed or not: a local row whose
          // remote copy is merely unreadable must not be deleted.
          const remoteIds = new Set<string>()
          for (const raw of result) {
            const rawId = (raw as { id?: unknown } | null)?.id
            if (typeof rawId === 'string') remoteIds.add(rawId)
            const row = mapRow(tc, raw)
            if (row) rows.push(row)
            else skipped++
          }
          const localIds = (await tc.table().toCollection().primaryKeys()) as string[]
          const shielded = (id: string) => pending.has(shieldKey(tc.remote, id))
          const incoming = rows.filter((r) => !shielded(r.id))
          const gone = localIds.filter((id) => !remoteIds.has(id) && !shielded(id))
          plans.push({ tc, incoming, gone })
          let others = 0
          for (const id of remoteIds) if (!pushed.has(shieldKey(tc.remote, id))) others++
          if (gone.length > EMPTY_CLOUD_MIN && others * EMPTY_CLOUD_RATIO <= gone.length) missing += gone.length
        }
        if (mayAsk && missing > 0) return
        for (const { tc, incoming, gone } of plans) {
          if (!union) {
            await tc.table().bulkPut(incoming)
            await tc.table().bulkDelete(gone)
            continue
          }
          // Union: the server's copy wins unless ours is newer (last-writer-
          // wins as everywhere); a row the server lacks is pushed, not deleted.
          const local = new Map(((await tc.table().toArray()) as { id: string }[]).map((r) => [r.id, r]))
          const push: { id: string }[] = []
          const put: { id: string }[] = []
          for (const r of incoming) {
            const mine = local.get(r.id)
            if (mine && tc.updatedAt && tc.updatedAt(mine) > tc.updatedAt(r)) push.push(mine)
            else put.push(r)
          }
          for (const id of gone) {
            const mine = local.get(id)
            if (mine) push.push(mine)
          }
          await tc.table().bulkPut(put)
          if (push.length > 0) {
            const ts = Date.now()
            await db.outbox.bulkAdd(
              push.map((row) => ({
                table: tc.remote as OutboxTable,
                op: 'upsert' as const,
                rowId: row.id,
                payload: row as OutboxPayload,
                ts,
              })),
            )
            queued += push.length
          }
        }
      })
      if (mayAsk && missing > 0) {
        setHold(missing)
        setStatus({ pullFailed: false })
        config.onPullDone?.(userId, false)
        return false
      }
      acceptOnce = false
      flushAfterPull = held || queued > 0
      setHold(0)
      if (union) {
        setSeed(false)
        if (queued > 0) await refreshCounts()
      }
      config.onPullDone?.(userId, true)
      if (skipped > 0) {
        console.warn(`cloudSync(${config.projectId}): skipped ${skipped} malformed remote row(s)`)
      }
      setStatus({ skipped, pullFailed: false })
      if (config.afterPull) {
        try {
          await config.afterPull()
        } catch (err) {
          console.warn(`cloudSync(${config.projectId}): afterPull failed`, err)
        }
        // It may have dropped outbox entries (e.g. a duplicate's dead-letter).
        await refreshCounts()
      }
      return true
    })
  }

  async function syncNow(): Promise<void> {
    // Guard the whole cycle: 'online' + 'visibilitychange' can fire together.
    if (running) return
    running = true
    try {
      await flush()
      // Only stamp lastSyncedAt on a real, complete pull (signed in + online).
      if (await pull()) {
        // A union pull queued local rows the server lacked: push them now.
        if (flushAfterPull) await flush()
        setStatus({ lastSyncedAt: Date.now() })
      }
    } finally {
      running = false
    }
  }

  async function onRealtime(
    tc: AnyTableSync,
    payload: { eventType: string; new: unknown; old: unknown },
  ): Promise<void> {
    const id =
      payload.eventType === 'DELETE'
        ? (payload.old as { id?: string } | null)?.id
        : (payload.new as { id?: string } | null)?.id
    if (typeof id !== 'string') return
    // A row we still have queued (or dead-lettered) is ours — ignore realtime
    // until it flushes, so an in-flight edit isn't clobbered and a locally
    // deleted-then-requeued row isn't resurrected. Only an entry for THIS
    // table counts: the same id may be queued for another table (see pull).
    // The rowId index narrows to a handful of entries; table is checked in memory.
    const queued = db.outbox.where('rowId').equals(id)
    if ((await queued.filter((e) => e.table === tc.remote).count()) > 0) return
    // Switched off (maybe a moment ago, on another device): ignore the event.
    if (!config.alwaysOn && syncGate) {
      const userId = await sessionUserId()
      if (!userId || !(await gateOpen(userId))) return
    }

    if (payload.eventType === 'DELETE') {
      if (tc.realtimeDeletes === false) return
      if (tc.realtimeDeletes === 'own') {
        // Realtime skips RLS for deletes: every subscriber gets every user's.
        const owner = (payload.old as { user_id?: unknown } | null)?.user_id
        if (typeof owner !== 'string' || owner !== (await sessionUserId())) return
      }
      await tc.table().delete(id)
      return
    }
    const incoming = mapRow(tc, payload.new)
    if (!incoming) return // malformed: ignore; the next pull reconciles
    if (tc.updatedAt) {
      const existing = await tc.table().get(id)
      // Last-writer-wins: drop a stale event whose row we already have newer.
      if (existing && tc.updatedAt(existing) > tc.updatedAt(incoming)) return
    }
    await tc.table().put(incoming)
  }

  const onOnline = () => void syncNow()
  const onVisible = () => {
    if (document.visibilityState === 'visible') void syncNow()
  }

  function start(): () => void {
    const client = supabase
    if (!client) return () => {}

    const openChannels = () => {
      if (channels.length > 0) return
      channels = config.tables
        .filter((tc) => tc.realtime)
        .map((tc) =>
          client
            .channel(`${config.projectId}:${tc.remote}`)
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: tc.remote },
              // Under the engine lock: an event applied while a pull is between
              // its select and its write would be overwritten by that pull's
              // older snapshot. Queued behind it, the event lands last and wins.
              (payload) =>
                void exclusive(() =>
                  onRealtime(
                    tc,
                    payload as unknown as {
                      eventType: string
                      new: unknown
                      old: unknown
                    },
                  ),
                ).catch((err: unknown) => console.warn(`cloudSync(${config.projectId}): realtime event failed`, err)),
            )
            .subscribe(),
        )
    }
    const closeChannels = () => {
      for (const ch of channels) void client.removeChannel(ch)
      channels = []
    }

    let stopped = false
    let unsubscribeGate = () => {}
    const gate = syncGate
    if (config.alwaysOn || !gate) {
      void syncNow()
      openChannels()
    } else {
      // Follow the switch: on = realtime + a sync now (a union pull if it was
      // off), off = no channel. Checks run one at a time, in order.
      let wasOn: boolean | null = null
      let chain: Promise<void> = Promise.resolve()
      const check = () => {
        chain = chain
          .then(async () => {
            if (stopped) return
            const userId = await sessionUserId()
            if (!userId || stopped) return
            const on = await gateOpen(userId)
            if (stopped || on === wasOn) return
            wasOn = on
            if (on) {
              openChannels()
              void syncNow()
            } else closeChannels()
          })
          .catch((err: unknown) => console.warn(`cloudSync(${config.projectId}): sync switch check failed`, err))
      }
      check()
      unsubscribeGate = gate.subscribe(check)
    }

    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      stopped = true
      unsubscribeGate()
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      closeChannels()
    }
  }

  /** After every local mutation: recount (UI badge) and try to push. */
  function afterMutation(): void {
    detached(() => {
      void refreshCounts()
      void flush()
    })
  }

  async function upsert<K extends OutboxTable>(remote: K, row: OutboxMap[K]): Promise<void> {
    const tc = tableFor(remote)
    await db.transaction('rw', tc.table(), db.outbox, async () => {
      await tc.table().put(row)
      await db.outbox.add({ table: remote, op: 'upsert', rowId: row.id, payload: row, ts: Date.now() })
    })
    afterMutation()
  }

  async function upsertMany<K extends OutboxTable>(remote: K, rows: OutboxMap[K][]): Promise<void> {
    if (rows.length === 0) return
    const tc = tableFor(remote)
    await db.transaction('rw', tc.table(), db.outbox, async () => {
      await tc.table().bulkPut(rows)
      const ts = Date.now()
      await db.outbox.bulkAdd(
        rows.map((row) => ({ table: remote, op: 'upsert' as const, rowId: row.id, payload: row, ts })),
      )
    })
    afterMutation()
  }

  async function remove(remote: OutboxTable, id: string): Promise<void> {
    const tc = tableFor(remote)
    await db.transaction('rw', tc.table(), db.outbox, async () => {
      await tc.table().delete(id)
      await db.outbox.add({ table: remote, op: 'delete', rowId: id, ts: Date.now() })
    })
    afterMutation()
  }

  async function removeMany(remote: OutboxTable, ids: string[]): Promise<void> {
    if (ids.length === 0) return
    const tc = tableFor(remote)
    await db.transaction('rw', tc.table(), db.outbox, async () => {
      await tc.table().bulkDelete(ids)
      const ts = Date.now()
      await db.outbox.bulkAdd(ids.map((id) => ({ table: remote, op: 'delete' as const, rowId: id, ts })))
    })
    afterMutation()
  }

  async function removeCascade(remote: OutboxTable, id: string, children: CascadeChild[]): Promise<void> {
    const tc = tableFor(remote)
    const kids = children.map((c) => ({ tc: tableFor(c.remote), key: c.key }))
    await db.transaction('rw', [tc.table(), ...kids.map((k) => k.tc.table()), db.outbox], async () => {
      // Children first (local only — the server's FK cascade removes them),
      // then the parent, then its single tombstone.
      for (const k of kids) await k.tc.table().where(k.key).equals(id).delete()
      await tc.table().delete(id)
      await db.outbox.add({ table: remote, op: 'delete', rowId: id, ts: Date.now() })
    })
    afterMutation()
  }

  async function retryDead(): Promise<void> {
    const tables = config.tables.map((t) => t.table())
    await db.transaction('rw', [...tables, db.outbox], async () => {
      const dead = (await db.outbox.orderBy('seq').toArray()).filter((e) => e.dead && remotes.has(e.table))
      if (dead.length === 0) return
      // A dead entry's payload may be stale: later edits of the same row may
      // have been pushed since (the queue skips dead entries). Re-pushing the
      // old payload would roll the server back. So requeue each row ONCE, at
      // the end of the queue, as its CURRENT local state: present → upsert of
      // the local row, absent → delete. Original relative order is kept, so a
      // parent still goes before its children.
      const latest = new Map<string, OutboxEntry>()
      for (const e of dead) latest.set(`${e.table}\u0000${e.rowId}`, e)
      await db.outbox.bulkDelete(dead.map((e) => e.seq!))
      const ts = Date.now()
      for (const e of latest.values()) {
        const local = (await tableFor(e.table).table().get(e.rowId)) as OutboxPayload | undefined
        await db.outbox.add(
          local
            ? { table: e.table, op: 'upsert', rowId: e.rowId, payload: local, ts, tries: 0, dead: 0 }
            : { table: e.table, op: 'delete', rowId: e.rowId, ts, tries: 0, dead: 0 },
        )
      }
    })
    afterMutation()
  }

  async function discardDead(): Promise<void> {
    const dead = (await db.outbox.toArray()).filter((e) => e.dead && remotes.has(e.table))
    if (dead.length > 0) await db.outbox.bulkDelete(dead.map((e) => e.seq!))
    await refreshCounts()
    // Reconcile with the server right away when possible (no-op signed out:
    // the rows then just wait, unshielded, for the next signed-in pull).
    detached(() => void syncNow())
  }

  function getStatus(): SyncStatus {
    return status
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  // Seed the initial counts (fire-and-forget; UI updates when it resolves).
  void refreshCounts()

  function localTables(): SyncedLocalTable[] {
    return config.tables.map((tc) => ({
      name: tc.table().name,
      remote: tc.remote as OutboxTable,
      updatedAt: tc.updatedAt as SyncedLocalTable['updatedAt'],
    }))
  }

  return {
    projectId: config.projectId,
    alwaysOn: config.alwaysOn === true,
    expectUnion: () => setSeed(true),
    keepLocal,
    acceptEmpty,
    flush,
    syncNow,
    start,
    upsert,
    upsertMany,
    remove,
    removeMany,
    removeCascade,
    retryDead,
    discardDead,
    localTables,
    tables: config.tables,
    getStatus,
    subscribe,
  }
}

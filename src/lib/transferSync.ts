import type { SyncStatus } from './cloudSync'
import { db, type TransferFile } from './db'
import { supabase } from './sync'

// Cloud layer for local-transfer, on top of the same local-first idea as the
// synced projects: files always live in IndexedDB; while signed in they also upload
// to the private Supabase Storage bucket "transfer", so other devices (and
// invited guests, via project_members) can fetch them or get a signed link.
//
// New uploads are scoped under the uploader's uid: "<uid>/<uuid>_<filename>".
// Storage RLS lets any member read/list everything, but only write/delete
// within their own "<uid>/" folder (the owner keeps full control, including
// legacy flat "<uuid>_<filename>" objects created before scoping). The uuid
// prefix (36 chars) keeps names collision-free and maps objects to local ids.
//
// D5: deletes go through an outbox of their own (db.transferDeletes): the
// local row goes at once, the Storage object is removed on the next signed-in,
// online pass (now, on reconnect or when the app comes back to the
// foreground), so an offline delete no longer leaves it behind. Re-uploading
// the same file (Undo) cancels its queued removal. Failures are kept in a
// SyncStatus-shaped status (transferStatus) that the sync health strip and the
// page show. Not a cloudSync engine: no sync switch, no dead letters.

const BUCKET = 'transfer'
/** Storage remove() takes a list; keep each request small. */
const REMOVE_CHUNK = 100

const fileNameFor = (f: { id: string; name: string }) => `${f.id}_${f.name}`
const pathFor = (uid: string, f: { id: string; name: string }) => `${uid}/${fileNameFor(f)}`

export interface RemoteFile {
  id: string
  name: string
  path: string
  size: number | null
}

// Parse a "<uuid>_<filename>" object *filename* (the last path segment) back
// into its local id + display name. Works for both flat legacy objects and
// files inside a "<uid>/" folder.
function parseFileName(objectName: string): { id: string; name: string } | null {
  if (objectName.length < 38 || objectName[36] !== '_') return null
  return { id: objectName.slice(0, 36), name: objectName.slice(37) }
}

const sizeOf = (obj: { metadata: unknown }) => (obj.metadata as { size?: number } | null)?.size ?? null

const errorText = (err: unknown): string =>
  err && typeof err === 'object' && 'message' in err && typeof err.message === 'string' && err.message
    ? err.message
    : String(err)

const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false

// --- Observable status --------------------------------------------------------

let status: SyncStatus = {
  pending: 0,
  dead: 0,
  lastSyncedAt: null,
  lastError: null,
  syncing: false,
  skipped: 0,
  retrying: 0,
  pullFailed: false,
  // Signed out (or not started yet): files are local-only by nature, nothing
  // is waiting on the cloud, so health has nothing to report.
  localOnly: true,
  emptyCloud: 0,
}
const listeners = new Set<() => void>()

function setStatus(patch: Partial<SyncStatus>): void {
  const next = { ...status, ...patch }
  if ((Object.keys(next) as (keyof SyncStatus)[]).every((k) => next[k] === status[k])) return
  status = next
  for (const l of listeners) l()
}

/** Whether the last session check found a signed-in user. */
let signedIn = false

/** Recount what still has to reach the cloud: files not uploaded yet plus
 *  queued removals. Counted only while signed in (see localOnly above). */
async function refreshCounts(): Promise<void> {
  const counts = await Promise.all([db.files.where('synced').equals(0).count(), db.transferDeletes.count()]).catch(
    () => null,
  )
  if (!counts) return
  const pending = signedIn ? counts[0] + counts[1] : 0
  setStatus({ pending, localOnly: !signedIn, retrying: pending > 0 ? status.retrying : 0 })
}

/** Local Transfer's sync status, shaped like a cloudSync engine's so the sync
 *  health strip (lib/engines.ts healthSources) can watch it. */
export const transferStatus = {
  getStatus: (): SyncStatus => status,
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

/** The signed-in user's id (null signed out), remembered for the status. */
async function sessionUserId(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id ?? null
  signedIn = uid !== null
  return uid
}

// --- Sync pass ----------------------------------------------------------------

/** Remove every queued Storage object. Returns the error that stopped it. */
async function flushDeletes(): Promise<string | null> {
  if (!supabase) return null
  const queued = await db.transferDeletes.toArray()
  for (let i = 0; i < queued.length; i += REMOVE_CHUNK) {
    const paths = queued.slice(i, i + REMOVE_CHUNK).map((d) => d.path)
    const { error } = await supabase.storage.from(BUCKET).remove(paths)
    if (error) return errorText(error)
    // Done, or not ours to remove (RLS answers with nothing removed, not an
    // error) or already gone: either way there is nothing left to retry.
    await db.transferDeletes.bulkDelete(paths)
  }
  return null
}

/** Why one file did not upload, naming it: the page and the health strip show this line. */
function uploadErrorText(name: string, err: unknown): string {
  const text = errorText(err)
  const code = err && typeof err === 'object' && 'statusCode' in err ? String(err.statusCode) : ''
  const tooBig = code === '413' || /too large|maximum allowed size/i.test(text)
  return `"${name}" non caricato: ${tooBig ? 'troppo grande per il cloud, resta solo su questo dispositivo' : text}`
}

/** Upload every local file that isn't in the cloud yet. A file that fails is
 *  left for the next pass and the others go on. Returns the first error. */
async function flushUploads(uid: string): Promise<string | null> {
  if (!supabase) return null
  const pending = await db.files.where('synced').equals(0).toArray()
  let firstError: string | null = null
  for (const f of pending) {
    // The connection went away: the rest would only fail one by one.
    if (firstError && !isOnline()) break
    const path = pathFor(uid, f)
    // Back on this device (Undo): it must not be removed after the upload.
    await db.transferDeletes.where('fileId').equals(f.id).delete()
    try {
      const { error } = await supabase.storage.from(BUCKET).upload(path, f.blob, { contentType: f.type, upsert: true })
      if (error) throw error
      await db.files.update(f.id, { synced: 1 as const, remoteUrl: path })
    } catch (err) {
      firstError ??= uploadErrorText(f.name, err)
    }
  }
  return firstError
}

let running: Promise<void> | null = null
let rerun = false

async function pass(): Promise<void> {
  const uid = await sessionUserId().catch(() => null)
  if (!uid || !isOnline()) return
  setStatus({ syncing: true })
  let error: string | null = null
  try {
    // A removal that fails must not hold back the uploads either.
    const removeError = await flushDeletes()
    error = (await flushUploads(uid)) ?? removeError
  } catch (err) {
    error = errorText(err)
  }
  await refreshCounts()
  if (error) {
    console.warn('transferSync:', error)
    setStatus({ syncing: false, lastError: error, retrying: status.pending })
  } else {
    setStatus({ syncing: false, lastError: null, retrying: 0, lastSyncedAt: Date.now() })
  }
}

/** Remove queued cloud objects, then upload every local file that isn't in
 *  the cloud yet. Safe to call often; a call during a pass runs one more. */
export async function syncTransfer(): Promise<void> {
  if (!supabase) return
  if (running) {
    rerun = true
    return running
  }
  running = (async () => {
    try {
      do {
        rerun = false
        await pass()
      } while (rerun)
      await refreshCounts()
    } finally {
      running = null
    }
  })()
  return running
}

/** Delete a file from this device and queue its cloud copy (if any) for
 *  removal; works offline and signed out. */
export async function deleteFile(f: TransferFile): Promise<void> {
  await db.transaction('rw', db.files, db.transferDeletes, async () => {
    await db.files.delete(f.id)
    if (f.synced === 1 && f.remoteUrl) {
      await db.transferDeletes.put({ path: f.remoteUrl, fileId: f.id, queuedAt: Date.now() })
    }
  })
  await refreshCounts()
  await syncTransfer()
}

/** Queue a cloud-only file for removal and try now. Resolves true once the
 *  object is gone, false while it waits (offline, or the error in status). */
export async function removeRemote(r: RemoteFile): Promise<boolean> {
  await db.transferDeletes.put({ path: r.path, fileId: r.id, queuedAt: Date.now() })
  await refreshCounts()
  await syncTransfer()
  return (await db.transferDeletes.get(r.path)) === undefined
}

/** Files in the cloud, e.g. uploaded from another device; null when the list
 *  can't be fetched (the reason goes to the status). Objects queued for
 *  removal are left out. */
export async function listRemote(): Promise<RemoteFile[] | null> {
  if (!supabase) return null
  const opts = { limit: 1000, sortBy: { column: 'created_at', order: 'desc' as const } }
  const failed = (err: unknown) => {
    // Offline is not a failure: the page simply shows what it has.
    if (isOnline()) setStatus({ pullFailed: true, lastError: errorText(err) })
    return null
  }
  const root = await supabase.storage.from(BUCKET).list('', opts)
  if (root.error || !root.data) return failed(root.error ?? 'No answer listing cloud files')

  const out: RemoteFile[] = []
  const folders: string[] = []
  for (const obj of root.data) {
    // supabase-js returns folders as entries with a null id; recurse into them.
    if (obj.id === null) {
      folders.push(obj.name)
      continue
    }
    // Legacy flat object at the bucket root.
    const parsed = parseFileName(obj.name)
    if (parsed) out.push({ ...parsed, path: obj.name, size: sizeOf(obj) })
  }

  // Each "<uid>/" folder holds one member's files.
  for (const folder of folders) {
    const sub = await supabase.storage.from(BUCKET).list(folder, opts)
    if (sub.error || !sub.data) return failed(sub.error ?? 'No answer listing cloud files')
    for (const obj of sub.data) {
      if (obj.id === null) continue
      const parsed = parseFileName(obj.name)
      if (parsed) out.push({ ...parsed, path: `${folder}/${obj.name}`, size: sizeOf(obj) })
    }
  }
  if (status.pullFailed) setStatus({ pullFailed: false, lastError: status.retrying > 0 ? status.lastError : null })
  const removing = new Set((await db.transferDeletes.toArray()).map((d) => d.path))
  return out.filter((r) => !removing.has(r.path))
}

/** Download a cloud file into the local stash. */
export async function downloadRemote(r: RemoteFile): Promise<void> {
  if (!supabase) return
  const { data, error } = await supabase.storage.from(BUCKET).download(r.path)
  if (error || !data) throw error ?? new Error('Download failed')
  await db.files.put({
    id: r.id,
    name: r.name,
    type: data.type || 'application/octet-stream',
    size: data.size,
    blob: data,
    createdAt: Date.now(),
    synced: 1,
    remoteUrl: r.path,
  })
}

/** A share link anyone can download for 7 days (no sign-in needed). */
export async function signedLink(f: TransferFile): Promise<string> {
  if (!supabase || f.synced !== 1 || !f.remoteUrl) throw new Error('Not uploaded yet')
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(f.remoteUrl, 60 * 60 * 24 * 7)
  if (error || !data) throw error ?? new Error('Could not create link')
  return data.signedUrl
}

const kick = () => void syncTransfer()
const onVisible = () => {
  if (document.visibilityState === 'visible') kick()
}

/** Start auto-sync (call when a session exists): now, on reconnect and when
 *  the app comes back to the foreground. Returns a stop function. */
export function startTransferSync(): () => void {
  if (!supabase) return () => {}
  kick()
  window.addEventListener('online', kick)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    window.removeEventListener('online', kick)
    document.removeEventListener('visibilitychange', onVisible)
    // Signed out: nothing is waiting on the cloud any more (see localOnly).
    signedIn = false
    setStatus({ lastError: null, retrying: 0, pullFailed: false })
    void refreshCounts()
  }
}

/** Test hook: back to the initial state. */
export function resetTransferStatusForTests(): void {
  signedIn = false
  rerun = false
  running = null
  status = { ...status, pending: 0, lastError: null, retrying: 0, pullFailed: false, localOnly: true, syncing: false }
}

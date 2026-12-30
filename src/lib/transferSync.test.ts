// D5: Local Transfer's cloud layer. A hand-made Storage fake (the shared
// fakeSupabase covers tables, not Storage): objects by path, a scriptable
// network/failure, and a session that can sign out.
import { db, resetDb } from '../test/fakeDb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TransferFile } from './db'
import { issueFor } from './syncHealth'

const fake = vi.hoisted(() => {
  const objects = new Map<string, Blob>()
  const state = {
    uid: 'u1' as string | null,
    down: false,
    failUpload: null as string | null,
    /** Fail only this path (null: every upload). */
    failPath: null as string | null,
    calls: [] as string[],
  }
  const err = (message: string) => ({ data: null, error: { message } })
  const bucket = {
    async upload(path: string, blob: Blob) {
      state.calls.push(`upload ${path}`)
      if (state.down) return err('Failed to fetch')
      if (state.failUpload && (state.failPath ?? path) === path) return err(state.failUpload)
      objects.set(path, blob)
      return { data: { path }, error: null }
    },
    async remove(paths: string[]) {
      state.calls.push(`remove ${paths.join(',')}`)
      if (state.down) return err('Failed to fetch')
      // Like Storage: objects that are not there (or not ours) are skipped.
      const gone = paths.filter((p) => objects.delete(p))
      return { data: gone.map((name) => ({ name })), error: null }
    },
    async list(prefix: string) {
      if (state.down) return err('Failed to fetch')
      const names = new Set<string>()
      const out: { id: string | null; name: string; metadata: unknown }[] = []
      for (const [path, blob] of objects) {
        const rest = prefix ? (path.startsWith(`${prefix}/`) ? path.slice(prefix.length + 1) : null) : path
        if (rest === null) continue
        const [head, ...tail] = rest.split('/')
        if (tail.length > 0) {
          if (!names.has(head!)) out.push({ id: null, name: head!, metadata: null })
          names.add(head!)
        } else out.push({ id: `obj-${path}`, name: rest, metadata: { size: blob.size } })
      }
      return { data: out, error: null }
    },
  }
  const client = {
    auth: {
      async getSession() {
        return { data: { session: state.uid ? { user: { id: state.uid } } : null } }
      },
    },
    storage: { from: () => bucket },
  }
  return { objects, state, client }
})

vi.mock('./sync', () => ({
  get supabase() {
    return fake.client
  },
}))

const {
  deleteFile,
  listRemote,
  removeRemote,
  resetTransferStatusForTests,
  startTransferSync,
  syncTransfer,
  transferStatus,
} = await import('./transferSync')

const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

function file(n: number, extra: Partial<TransferFile> = {}): TransferFile {
  return {
    id: ID(n),
    name: `f${n}.txt`,
    type: 'text/plain',
    size: 1,
    blob: new Blob(['x']),
    createdAt: n,
    synced: 0,
    ...extra,
  }
}

const path = (n: number, uid = 'u1') => `${uid}/${ID(n)}_f${n}.txt`

let online = true

beforeEach(async () => {
  await resetDb()
  fake.objects.clear()
  Object.assign(fake.state, { uid: 'u1', down: false, failUpload: null, failPath: null, calls: [] })
  online = true
  vi.stubGlobal('navigator', {
    get onLine() {
      return online
    },
  })
  resetTransferStatusForTests()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('transferSync', () => {
  it('uploads pending files under the uid folder and reports a clean status', async () => {
    await db.files.add(file(1))
    await syncTransfer()
    expect(await db.files.get(ID(1))).toMatchObject({ synced: 1, remoteUrl: path(1) })
    expect(fake.objects.has(path(1))).toBe(true)
    expect(transferStatus.getStatus()).toMatchObject({ pending: 0, retrying: 0, lastError: null, localOnly: false })
    expect(transferStatus.getStatus().lastSyncedAt).not.toBeNull()
  })

  it('an offline delete queues the Storage removal and runs it on reconnect', async () => {
    fake.objects.set(path(1), new Blob(['x']))
    await db.files.add(file(1, { synced: 1, remoteUrl: path(1) }))
    online = false
    await deleteFile((await db.files.get(ID(1)))!)
    expect(await db.files.get(ID(1))).toBeUndefined()
    expect(await db.transferDeletes.get(path(1))).toMatchObject({ fileId: ID(1) })
    expect(fake.objects.has(path(1))).toBe(true)
    expect(transferStatus.getStatus().pending).toBe(1)
    // The cloud list no longer shows it while the removal waits.
    online = true
    fake.state.down = true
    expect(await listRemote()).toBeNull()
    fake.state.down = false
    expect(await listRemote()).toEqual([])

    await syncTransfer() // what 'online' / foreground triggers
    expect(fake.objects.has(path(1))).toBe(false)
    expect(await db.transferDeletes.count()).toBe(0)
    expect(transferStatus.getStatus().pending).toBe(0)
  })

  it('a signed-out delete waits for a session', async () => {
    await db.files.add(file(1, { synced: 1, remoteUrl: path(1) }))
    fake.objects.set(path(1), new Blob(['x']))
    fake.state.uid = null
    await deleteFile((await db.files.get(ID(1)))!)
    expect(fake.objects.has(path(1))).toBe(true)
    // Signed out nothing is reported as waiting.
    expect(transferStatus.getStatus()).toMatchObject({ pending: 0, localOnly: true })
    expect(issueFor(transferStatus.getStatus(), Infinity).severity).toBe('ok')
    fake.state.uid = 'u1'
    await syncTransfer()
    expect(fake.objects.has(path(1))).toBe(false)
  })

  it('Undo before the removal ran cancels it and uploads the file again', async () => {
    fake.objects.set(path(1), new Blob(['x']))
    const f = file(1, { synced: 1, remoteUrl: path(1) })
    await db.files.add(f)
    online = false
    await deleteFile(f)
    await db.files.put({ ...f, synced: 0, remoteUrl: undefined })
    online = true
    await syncTransfer()
    expect(await db.transferDeletes.count()).toBe(0)
    expect(fake.objects.has(path(1))).toBe(true)
    expect(await db.files.get(ID(1))).toMatchObject({ synced: 1 })
  })

  it('surfaces upload errors in the status (health warns) and clears them on success', async () => {
    await db.files.bulkAdd([file(1), file(2)])
    fake.state.failUpload = 'Payload too large'
    await syncTransfer()
    const s = transferStatus.getStatus()
    expect(s).toMatchObject({ pending: 2, retrying: 2 })
    expect(s.lastError).toMatch(/^"f1\.txt" non caricato: troppo grande/)
    expect(issueFor(s, 0)).toMatchObject({ severity: 'warn' })
    fake.state.failUpload = null
    await syncTransfer()
    expect(transferStatus.getStatus()).toMatchObject({ pending: 0, retrying: 0, lastError: null })
  })

  it('a file that cannot upload does not hold back the others, and is named', async () => {
    await db.files.bulkAdd([file(1), file(2), file(3)])
    Object.assign(fake.state, { failUpload: 'The object exceeded the maximum allowed size', failPath: path(1) })
    await syncTransfer()
    expect((await db.files.orderBy('createdAt').toArray()).map((f) => f.synced)).toEqual([0, 1, 1])
    expect(transferStatus.getStatus()).toMatchObject({ pending: 1, retrying: 1 })
    expect(transferStatus.getStatus().lastError).toContain('f1.txt')
  })

  it('surfaces a failed removal and keeps it queued', async () => {
    fake.objects.set(path(1), new Blob(['x']))
    fake.state.down = true // navigator says online, requests fail
    const gone = await removeRemote({ id: ID(1), name: 'f1.txt', path: path(1), size: 1 })
    expect(gone).toBe(false)
    expect(transferStatus.getStatus()).toMatchObject({ pending: 1, retrying: 1, lastError: 'Failed to fetch' })
    fake.state.down = false
    expect(await removeRemote({ id: ID(1), name: 'f1.txt', path: path(1), size: 1 })).toBe(true)
    expect(fake.objects.has(path(1))).toBe(false)
  })

  it('reports a failed cloud listing while online, not while offline', async () => {
    fake.state.down = true
    online = false
    expect(await listRemote()).toBeNull()
    expect(transferStatus.getStatus().pullFailed).toBe(false)
    online = true
    expect(await listRemote()).toBeNull()
    expect(transferStatus.getStatus()).toMatchObject({ pullFailed: true, lastError: 'Failed to fetch' })
    fake.state.down = false
    fake.objects.set(path(3, 'u2'), new Blob(['x']))
    expect(await listRemote()).toEqual([{ id: ID(3), name: 'f3.txt', path: path(3, 'u2'), size: 1 }])
    expect(transferStatus.getStatus()).toMatchObject({ pullFailed: false, lastError: null })
  })

  it('start syncs now and on reconnect; stop goes back to local-only', async () => {
    const win = new EventTarget()
    const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' })
    vi.stubGlobal('window', win)
    vi.stubGlobal('document', doc)
    await db.files.add(file(1))
    const stop = startTransferSync()
    await vi.waitFor(async () => expect((await db.files.get(ID(1)))?.synced).toBe(1))
    await db.files.add(file(2))
    win.dispatchEvent(new Event('online'))
    await vi.waitFor(async () => expect((await db.files.get(ID(2)))?.synced).toBe(1))
    stop()
    await vi.waitFor(() => expect(transferStatus.getStatus().localOnly).toBe(true))
  })
})

// SY1 sync switch, engine side (src/lib/cloudSync.ts + SyncGate): off = no
// push, no pull, no realtime, outbox untouched; off -> on = a union pull that
// pushes local-only / newer rows and deletes nothing (only where the gate says
// the cloud copy may be gone); a gate that cannot answer is closed but not
// remembered as "was off".
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import { createCloudSync, setSyncGate, type CloudSync, type SyncGate, type TableSync } from './cloudSync'
import type { Todo } from './db'

const fake = await vi.hoisted(async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return createFakeSupabase() as FakeSupabase
})
vi.mock('./sync', () => ({
  get supabase() {
    return fake.client
  },
  syncEnabled: true,
}))

interface TodoRow {
  id: string
  text: string
  done: boolean
  created_at: number
  updated_at: number
}
const todosTable: TableSync<Todo, TodoRow> = {
  remote: 'todos',
  table: () => db.todos,
  columns: 'id, text, done, created_at, updated_at',
  realtime: true,
  updatedAt: (t) => t.updatedAt,
  toRow: (t) => ({ id: t.id, text: t.text, done: t.done === 1, created_at: t.createdAt, updated_at: t.updatedAt }),
  fromRow: (r) => ({
    id: r.id,
    text: r.text,
    done: r.done ? 1 : 0,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}
const todo = (id: string, text = id, updatedAt = 1): Todo => ({ id, text, done: 0, createdAt: 1, updatedAt })
const row = (t: Todo) => todosTable.toRow(t)
const serverRows = () => (fake.remote.todos ?? []) as unknown as TodoRow[]
const byId = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id))

// A scriptable gate.
let on = false
let broken = false
let union = true
const gateListeners = new Set<() => void>()
const gate: SyncGate = {
  isOn: async () => {
    if (broken) throw new Error('unknown')
    return on
  },
  subscribe(l) {
    gateListeners.add(l)
    return () => gateListeners.delete(l)
  },
  resumeAsUnion: () => union,
}
const flip = (v: boolean) => {
  on = v
  for (const l of gateListeners) l()
}

let eng: CloudSync
const settle = () =>
  drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}|${eng.getStatus().syncing}`)

beforeEach(async () => {
  await resetDb()
  fake.reset()
  on = false
  broken = false
  union = true
  gateListeners.clear()
  setSyncGate(gate)
  eng = createCloudSync({ projectId: 'todo', tables: [todosTable] })
})
afterEach(async () => {
  await settle()
  setSyncGate(null)
  vi.unstubAllGlobals()
})

describe('switched off', () => {
  it('no push, no pull: the outbox waits untouched and the status says local only', async () => {
    fake.remote.todos = [row(todo('server'))]
    await eng.upsert('todos', todo('mine'))
    await settle()
    await eng.syncNow()
    await settle()
    expect(fake.calls).toHaveLength(0)
    const outbox = await db.outbox.toArray()
    expect(outbox).toHaveLength(1)
    expect(outbox[0]).toMatchObject({ rowId: 'mine', op: 'upsert' })
    expect(outbox[0]!.dead ?? 0).toBe(0)
    expect(outbox[0]!.tries ?? 0).toBe(0)
    expect(eng.getStatus()).toMatchObject({ localOnly: true, pending: 1, dead: 0 })
    expect(await db.todos.get('server')).toBeUndefined()
  })

  it('no realtime channel while off; turning on opens it and syncs', async () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    await eng.upsert('todos', todo('mine'))
    const stop = eng.start()
    await settle()
    expect(fake.channels).toEqual([])
    expect(fake.calls).toHaveLength(0)

    flip(true)
    await settle()
    expect(fake.channels).toEqual(['todo:todos'])
    expect(serverRows().map((r) => r.id)).toEqual(['mine'])
    expect(eng.getStatus().localOnly).toBe(false)
    stop()
  })

  it('a realtime event arriving after the switch went off is ignored', async () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    on = true
    await db.todos.put(todo('r', 'local', 10))
    fake.remote.todos = [row(todo('r', 'local', 10))]
    const stop = eng.start()
    await settle()
    on = false // turned off on another device; the channel has not closed yet
    fake.emit('todos', { eventType: 'DELETE', new: null, old: { id: 'r' } })
    fake.emit('todos', { eventType: 'UPDATE', new: row(todo('r', 'theirs', 99)), old: null })
    await drain(async () => JSON.stringify(await db.todos.toArray()))
    expect(await db.todos.get('r')).toMatchObject({ text: 'local' })
    stop()
  })
})

describe('off -> on', () => {
  async function scenario() {
    // Server: a (older than ours), c (only there). Local: a (newer), b (only
    // here, already synced once: no outbox entry, e.g. a deleted cloud copy).
    fake.remote.todos = [row(todo('a', 'server-a', 5)), row(todo('c', 'server-c', 5))]
    await db.todos.bulkPut([todo('a', 'local-a', 9), todo('b', 'local-b', 3)])
    await eng.syncNow() // off: seen off, nothing sent
    await settle()
    expect(fake.calls).toHaveLength(0)
    on = true
    await eng.syncNow()
    await settle()
  }

  it('the first pull is a union: local-only and newer rows are pushed, nothing is deleted', async () => {
    await scenario()
    expect(byId(await db.todos.toArray()).map((t) => `${t.id}:${t.text}`)).toEqual([
      'a:local-a',
      'b:local-b',
      'c:server-c',
    ])
    expect(byId(serverRows()).map((r) => `${r.id}:${r.text}`)).toEqual(['a:local-a', 'b:local-b', 'c:server-c'])
    expect(fake.calls.filter((c) => c.op === 'delete')).toHaveLength(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('only the first pull after off is a union; later pulls are the source of truth again', async () => {
    await scenario()
    fake.remote.todos = serverRows().filter((r) => r.id !== 'b') // deleted on another device
    await eng.syncNow()
    await settle()
    expect(await db.todos.get('b')).toBeUndefined()
  })

  it('a project whose cloud copy cannot be deleted (shared) resumes with a normal pull', async () => {
    union = false
    await scenario()
    expect(byId(await db.todos.toArray()).map((t) => `${t.id}:${t.text}`)).toEqual(['a:server-a', 'c:server-c'])
    expect(fake.calls.filter((c) => c.op === 'upsert')).toHaveLength(0)
  })

  it('expectUnion() forces the union even if the engine never saw the switch off', async () => {
    union = false
    on = true
    fake.remote.todos = []
    await db.todos.put(todo('kept'))
    eng.expectUnion()
    await eng.syncNow()
    await settle()
    expect(await db.todos.get('kept')).toBeDefined()
    expect(serverRows().map((r) => r.id)).toEqual(['kept'])
  })
})

describe('gate cannot answer', () => {
  it('fails closed (nothing sent) without being remembered as "was off"', async () => {
    broken = true
    fake.remote.todos = []
    await db.todos.put(todo('synced-before'))
    await eng.upsert('todos', todo('queued'))
    await eng.syncNow()
    await settle()
    expect(fake.calls).toHaveLength(0)
    expect(eng.getStatus().localOnly).toBe(false)
    expect(await db.outbox.count()).toBe(1)

    // Answer comes back "on": a normal pull (the server is the truth), queued rows pushed.
    broken = false
    on = true
    await eng.syncNow()
    await settle()
    expect(serverRows().map((r) => r.id)).toEqual(['queued'])
    expect(await db.todos.get('synced-before')).toBeUndefined()
  })

  it('alwaysOn engines never ask the gate', async () => {
    broken = true
    const always = createCloudSync({ projectId: 'project-prefs', tables: [todosTable], alwaysOn: true })
    await always.upsert('todos', todo('x'))
    await drain(async () => `${fake.calls.length}|${await db.outbox.count()}`)
    expect(serverRows().map((r) => r.id)).toEqual(['x'])
  })
})

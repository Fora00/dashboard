// Engine-level checks for the home grid's per-user starred/hidden prefs:
// local-first writes (signed out), the remote row shape (no user_id, nullable
// hidden), only upserts (never a delete), pull as source of truth, realtime
// LWW with DELETEs ignored (ids collide across users), malformed rows skipped,
// and the Dexie v17 rows reaching the server instead of being wiped by the
// first pull.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// fakeDb first: it installs fake-indexeddb before Dexie loads.
import { db, resetDb } from '../test/fakeDb'
import { drain, until } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'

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

const { onPrefsPulled, projectPrefsTable, setHiddenPref, setSyncPref, sync, toggleStarPref } =
  await import('./projectPrefsSync')

const settle = () =>
  drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}|${sync.getStatus().syncing}`)
const pushed = () => fake.calls.filter((c) => c.op !== 'select')

beforeEach(async () => {
  await resetDb()
  fake.reset()
})
afterEach(settle)

describe('project prefs sync', () => {
  it('signed in: pushes the snake_case row, hidden null when unset, never a user_id', async () => {
    await toggleStarPref('links')
    await settle()
    expect(pushed()).toEqual([
      {
        table: 'project_prefs',
        op: 'upsert',
        arg: { id: 'links', starred: true, hidden: null, layout: null, updated_at: expect.any(Number) },
      },
    ])
    expect(pushed()[0]!.arg).not.toHaveProperty('user_id')
    expect(await db.outbox.count()).toBe(0)
  })

  it('star and hidden are independent fields of one row; unstar is an upsert, not a delete', async () => {
    await setHiddenPref('todo', false)
    await toggleStarPref('todo')
    await toggleStarPref('todo')
    await setHiddenPref('todo', true)
    await settle()
    expect(await db.projectPrefs.get('todo')).toMatchObject({ starred: 0, hidden: 1 })
    expect(pushed().every((c) => c.op === 'upsert')).toBe(true)
    expect(fake.remote.project_prefs).toEqual([
      { id: 'todo', starred: false, hidden: true, layout: null, updated_at: expect.any(Number) },
    ])
  })

  it('realtime: newer updates apply, stale ones lose, DELETEs are ignored', async () => {
    await toggleStarPref('links')
    await settle()
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    const stop = sync.start()
    await settle()
    const local = (await db.projectPrefs.get('links'))!
    // Another user's row with the same project id going away (account
    // deletion cascade): Realtime broadcasts it to us with just the old key.
    fake.emit('project_prefs', { eventType: 'DELETE', new: null, old: { id: 'links', user_id: 'someone-else' } })
    fake.emit('project_prefs', {
      eventType: 'UPDATE',
      new: { id: 'links', starred: false, hidden: true, updated_at: local.updatedAt - 1 },
      old: null,
    })
    await settle()
    expect(await db.projectPrefs.get('links')).toMatchObject({ starred: 1, hidden: null })
    fake.emit('project_prefs', {
      eventType: 'UPDATE',
      new: { id: 'links', starred: false, hidden: true, updated_at: local.updatedAt + 1000 },
      old: null,
    })
    await until(async () => (await db.projectPrefs.get('links'))?.hidden === 1)
    expect((await db.projectPrefs.get('links'))?.starred).toBe(0)
    stop()
    vi.unstubAllGlobals()
  })

  it('toRow/fromRow round-trip all three hidden states', () => {
    for (const hidden of [null, 0, 1] as const) {
      const local = { id: 'links', starred: 1 as const, hidden, layout: null, updatedAt: 9 }
      expect(projectPrefsTable.fromRow(projectPrefsTable.toRow(local))).toEqual(local)
    }
  })

  it('choices migrated by the v17 upgrade are pushed (updated_at 0), not wiped by the first pull', async () => {
    fake.signOut()
    // What the v17 upgrade leaves behind: the row plus its queued upsert.
    const legacy = { id: 'todo', starred: 1 as const, hidden: 0 as const, updatedAt: 0 }
    await db.projectPrefs.put(legacy)
    await db.outbox.add({ table: 'project_prefs', op: 'upsert', rowId: 'todo', payload: legacy, ts: 1 })
    fake.signIn()
    // Another device already has a different project's prefs on the server.
    fake.remote.project_prefs = [{ id: 'links', starred: true, hidden: null, updated_at: 7 }] as never
    await sync.syncNow()
    await settle()
    expect(pushed()[0]?.arg).toEqual({ id: 'todo', starred: true, hidden: false, layout: null, updated_at: 0 })
    expect((await db.projectPrefs.toCollection().primaryKeys()).sort()).toEqual(['links', 'todo'])
  })

  it('sync choice (SY1): round-trips true/false/null, kept by a star toggle, omitted when never chosen', async () => {
    await setSyncPref('todo', false)
    await settle()
    expect(pushed().at(-1)?.arg).toMatchObject({ id: 'todo', sync: false })
    await toggleStarPref('todo')
    await settle()
    expect(pushed().at(-1)?.arg).toMatchObject({ id: 'todo', starred: true, sync: false })
    expect(await db.projectPrefs.get('todo')).toMatchObject({ starred: 1, sync: false })
    await setSyncPref('todo', null)
    await settle()
    expect(pushed().at(-1)?.arg).toMatchObject({ id: 'todo', sync: null })
    // Never chosen: the column is left out, so an upsert never overwrites it.
    await toggleStarPref('links')
    await settle()
    expect(pushed().at(-1)?.arg).not.toHaveProperty('sync')

    for (const v of [true, false] as const) {
      const local = projectPrefsTable.fromRow({
        id: 'x',
        starred: false,
        hidden: null,
        layout: null,
        sync: v,
        updated_at: 1,
      })
      expect(local.sync).toBe(v)
      expect(projectPrefsTable.toRow(local).sync).toBe(v)
    }
    // No choice on the server (null or no column): absent locally, omitted on push.
    for (const r of [{ sync: null }, {}]) {
      const local = projectPrefsTable.fromRow({
        id: 'x',
        starred: false,
        hidden: null,
        layout: null,
        updated_at: 1,
        ...r,
      })
      expect(local).not.toHaveProperty('sync')
      expect(projectPrefsTable.toRow(local)).not.toHaveProperty('sync')
    }
    expect(() =>
      projectPrefsTable.fromRow({
        id: 'x',
        starred: false,
        hidden: null,
        layout: null,
        sync: 'yes' as never,
        updated_at: 1,
      }),
    ).toThrow(/sync/)
  })

  it('pull reads the sync column and tells the switch it finished', async () => {
    const seen: [string, boolean][] = []
    const off = onPrefsPulled((u, ok) => seen.push([u, ok]))
    fake.remote.project_prefs = [{ id: 'learning', starred: false, hidden: null, sync: true, updated_at: 3 }] as never
    await sync.syncNow()
    await settle()
    expect(await db.projectPrefs.get('learning')).toMatchObject({ sync: true })
    expect(fake.calls.find((c) => c.op === 'select')?.arg).toContain('sync')
    expect(seen).toEqual([['test-user', true]])
    fake.failNext('select', { message: 'boom', status: 500 })
    await sync.syncNow()
    await settle()
    expect(seen.at(-1)).toEqual(['test-user', false])
    off()
  })
})

// RV10: a quick week ("Inizia la settimana") never replaces a plan imported on
// another device, whichever reaches the server first. The other device is
// played by what it leaves in the fake server's life_weeks. Invented data only.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import type { LifePlan, LifeWeek } from './db'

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

const { addDayFocus, addFocus, editWeek, importWeek, removeFocus, setFocusDone, startQuickWeek, sync } =
  await import('./lifeSync')
const { weeksTable } = await import('./lifeSync.tables')

const WEEK = '2026-09-28'
const IMPORTED: LifePlan = {
  version: 1,
  week: WEEK,
  focus: [
    { id: 'f1', title: 'Imported one' },
    { id: 'f2', title: 'Imported two' },
    { id: 'f3', title: 'Imported three' },
  ],
  rules: ['A rule'],
  tasks: [],
  trackers: [],
  sundayCheck: [{ id: 'q1', label: 'A question', type: 'text' }],
  checkins: [],
  recap: [{ id: 'r1', label: 'Recap', kind: 'minimum', weeks: [{ week: '2026-09-21', done: 3, of: 7 }] }],
  playbook: { section: 'Section', practice: 'Practice' },
  engines: { attention: {}, lens: 'mind', lensNote: 'note' },
}

type Row = ReturnType<typeof weeksTable.toRow>
const server = () => (fake.remote.life_weeks as unknown as Row[] | undefined)?.[0]
const onServer = (week: Partial<LifeWeek> & { plan: LifePlan }) => {
  const row = weeksTable.toRow({ id: WEEK, week: WEEK, importedAt: 1000, updatedAt: 1000, ...week })
  fake.remote.life_weeks = [row]
}
const settled = () => drain(async () => `${fake.calls.length}|${await db.outbox.count()}`)
const syncUp = async () => {
  await sync.syncNow()
  await settled()
}
const local = async () => (await db.lifeWeeks.get(WEEK))!
const titles = (plan: LifePlan | undefined) => plan?.focus.map((f) => f.title)
const ALL = ['Imported one', 'Imported two', 'Imported three', 'Typed']

/** Offline: start the quick week and type one line. Returns the line's id. */
async function quickOffline(title = 'Typed'): Promise<string> {
  fake.setNetwork('down')
  await startQuickWeek(WEEK)
  await addFocus(WEEK, title)
  await settled()
  return (await local()).plan.focus[0]!.id
}

/** Server and device both hold the imported plan whole plus the typed line, nothing left to send. */
async function expectMerged() {
  expect(server()?.plan).toEqual({
    ...IMPORTED,
    focus: [...IMPORTED.focus, expect.objectContaining({ title: 'Typed' })],
  })
  expect((await local()).plan).toEqual(server()?.plan)
  expect(server()!.imported_at).toBeGreaterThan(0)
  expect(await db.outbox.count()).toBe(0)
}

beforeEach(async () => {
  fake.reset()
  await resetDb()
})
afterEach(settled)

describe('quick week and imported plan meet', () => {
  it('imported first: the plan stays whole, the typed line is appended with its tick', async () => {
    const id = await quickOffline()
    await setFocusDone(WEEK, id, true)
    onServer({ plan: IMPORTED })
    fake.setNetwork('up')
    await syncUp()
    await expectMerged()
    expect(server()!.plan.focus.at(-1)!.id).toBe(id)
    expect((await db.lifeEntries.get(`${WEEK}:focus:${id}`))?.value).toEqual({ done: true })
    const after = server()
    await syncUp()
    expect(server()).toEqual(after)
  })

  // The import is older (made offline, sent late) or newer than the quick week.
  it.each([
    ['older', Date.now() + 60_000],
    ['newer', 1000],
  ])('quick week first, the import arrives later and is %s', async (_age, quickAt) => {
    fake.setNetwork('down')
    await importWeek(IMPORTED)
    const quick = { ...IMPORTED, focus: [{ id: 'q', title: 'Typed' }], rules: [], recap: [], sundayCheck: [] }
    delete (quick as Partial<LifePlan>).playbook
    onServer({ plan: quick, importedAt: -500, updatedAt: quickAt })
    fake.setNetwork('up')
    await syncUp()
    await expectMerged()
    expect(server()!.updated_at).toBeGreaterThan(quickAt)
  })

  it.each(['imported plan', 'nothing'])(
    'the answer is lost with %s on the server: the retry adds nothing twice',
    async (had) => {
      await quickOffline()
      if (had === 'imported plan') onServer({ plan: IMPORTED })
      fake.setNetwork('up')
      fake.loseNextAnswer(had === 'imported plan' ? 'update' : 'insert')
      await syncUp()
      expect(fake.calls.filter((c) => c.op === 'insert' || c.op === 'update')).toHaveLength(2)
      expect(titles(server()?.plan)).toEqual(had === 'imported plan' ? ALL : ['Typed'])
      expect(await db.outbox.count()).toBe(0)
    },
  )

  it('the import lands between the read and the write: read again, then merge', async () => {
    await quickOffline()
    fake.setNetwork('up')
    const release = fake.holdSelects()
    const run = sync.syncNow()
    await settled()
    onServer({ plan: IMPORTED })
    release()
    await run
    await settled()
    await expectMerged()
  })

  it('a quick week started while a flush is running is not pushed blindly', async () => {
    onServer({ plan: IMPORTED })
    const from = fake.client.from.bind(fake.client)
    const spy = vi.spyOn(fake.client, 'from').mockImplementation((table: string) => {
      const real = from(table)
      if (table !== 'life_day_focus') return real
      return {
        ...real,
        upsert: async (rows: Parameters<typeof real.upsert>[0]) => {
          if (!(await db.lifeWeeks.get(WEEK))) {
            await startQuickWeek(WEEK)
            await addFocus(WEEK, 'Typed')
          }
          return real.upsert(rows)
        },
      }
    })
    await addDayFocus(WEEK, ['Line'])
    await settled()
    spy.mockRestore()
    await expectMerged()
  })

  it('same line on both sides: kept once, a tick made on the phone moves to it', async () => {
    const id = await quickOffline('imported TWO')
    await setFocusDone(WEEK, id, true)
    onServer({ plan: IMPORTED })
    fake.setNetwork('up')
    await syncUp()
    expect(server()?.plan).toEqual(IMPORTED)
    expect((await db.lifeEntries.get(`${WEEK}:focus:f2`))?.value).toEqual({ done: true })
  })

  it('a quick week edited by hand is still one: the plan wins, added tasks and check-ins are appended', async () => {
    await quickOffline()
    const { plan } = await local()
    await editWeek({
      ...plan,
      rules: ['Another rule'],
      tasks: [{ id: 't1', title: 'Task', when: null, deadline: null, area: null, project: null, tags: [], notes: '' }],
      checkins: [{ id: 'c1', date: '2026-09-30', label: 'Check' }],
    })
    onServer({ plan: IMPORTED })
    fake.setNetwork('up')
    await syncUp()
    expect(titles(server()?.plan)).toEqual(ALL)
    expect(server()!.plan).toMatchObject({ rules: ['A rule'], tasks: [{ id: 't1' }], checkins: [{ id: 'c1' }] })
  })

  it('a week made from scratch in the editor on a device that has not synced gives way too', async () => {
    fake.setNetwork('down')
    await editWeek({ ...IMPORTED, focus: [{ id: 'h1', title: 'Typed' }], rules: ['By hand'], recap: [] })
    await settled()
    onServer({ plan: IMPORTED })
    fake.setNetwork('up')
    await syncUp()
    await expectMerged()
  })
})

describe('quick week alone', () => {
  it('signed out: works, and an import on the same device keeps the typed line', async () => {
    fake.signOut()
    expect(await startQuickWeek(WEEK)).toBe(true)
    expect(await startQuickWeek(WEEK)).toBe(false)
    await addFocus(WEEK, 'Typed')
    await importWeek(IMPORTED)
    expect(titles((await local()).plan)).toEqual(ALL)
    expect(fake.calls).toEqual([])
    fake.signIn()
    await syncUp()
    await expectMerged()
  })

  it('its own later edits are edits, not a merge: a removed line stays removed', async () => {
    const id = await quickOffline()
    fake.setNetwork('up')
    await syncUp()
    expect(titles(server()?.plan)).toEqual(['Typed'])
    await removeFocus(WEEK, id)
    await settled()
    expect(titles(server()?.plan)).toEqual([])
  })

  it('a refusal by the server never lets the quick week through, and does not lose it', async () => {
    await quickOffline()
    onServer({ plan: IMPORTED })
    fake.setNetwork('up')
    fake.rejectWith((t, op) => (t === 'life_weeks' && op === 'update' ? { code: '23514', message: 'check' } : null))
    for (let i = 0; i < 10; i++) await syncUp()
    expect(server()?.plan).toEqual(IMPORTED)
    expect(titles((await local()).plan)).toEqual(['Typed'])
    fake.rejectWith(null)
    await sync.retryDead()
    await settled()
    await expectMerged()
  })
})

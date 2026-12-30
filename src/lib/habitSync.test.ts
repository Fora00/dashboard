// H2: the same habit checked on two devices must never get stuck or
// duplicate. Check ids are deterministic (habit + day), a 23505 from a
// pre-deterministic check counts as done, and local duplicates are harmless
// (unchecking removes them all; every pull collapses them).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import {
  addHabit,
  checkId,
  daysInRange,
  dedupeChecks,
  MAX_REST_RANGE,
  dayLevelError,
  dayRows,
  restoreDay,
  setVerdict,
  addExtraTap,
  setDayCount,
  setDayLevel,
  setDayState,
  setRestRange,
  setSlipCount,
  setArchived,
  sync,
  toggleCheck,
  updateHabit,
  deleteHabit,
} from './habitSync'
import { dayKey } from './dates'
import type { HabitCheck, LifeEngineKey } from './db'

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

const settle = () => drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}`)
const DAY = '2026-10-08'
const check = (id: string, createdAt = 1): HabitCheck => ({ id, habitId: 'h1', day: DAY, createdAt })
const checkRow = (c: HabitCheck) => ({ id: c.id, habit_id: c.habitId, day: c.day, created_at: c.createdAt })

beforeEach(async () => {
  await resetDb()
  fake.reset()
  vi.unstubAllGlobals()
  vi.stubGlobal('navigator', { onLine: true })
})
afterEach(async () => {
  await settle()
  vi.unstubAllGlobals()
})

describe('deterministic check ids', () => {
  it('the same habit and day give the same id; another day or habit does not', () => {
    expect(checkId('h1', DAY)).toBe(checkId('h1', DAY))
    expect(checkId('h1', DAY)).not.toBe(checkId('h1', '2026-10-09'))
    expect(checkId('h1', DAY)).not.toBe(checkId('h2', DAY))
    expect(checkId('h1', DAY)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('two devices checking offline push the same row: one server row, no error', async () => {
    await toggleCheck('h1', DAY) // device A
    await settle()
    // Device B: same check made independently (same id by construction).
    await db.habitChecks.clear()
    await toggleCheck('h1', DAY)
    await settle()
    expect(fake.remote.habit_checks?.map((r) => r.id)).toEqual([checkId('h1', DAY)])
    expect(await db.outbox.count()).toBe(0)
    expect(sync.getStatus().dead).toBe(0)
  })
})

describe('legacy duplicates', () => {
  it('a 23505 on habit_checks is treated as already done, not dead-lettered', async () => {
    fake.rejectWith((t, op) =>
      t === 'habit_checks' && op === 'upsert' ? { code: '23505', message: 'duplicate key', status: 409 } : null,
    )
    await toggleCheck('h1', DAY)
    await settle()
    expect(await db.outbox.count()).toBe(0)
    expect(sync.getStatus().dead).toBe(0)
  })

  it('unchecking removes every local check of that habit and day', async () => {
    await db.habitChecks.bulkPut([check('legacy-a'), check('legacy-b')])
    vi.stubGlobal('navigator', { onLine: false })
    await toggleCheck('h1', DAY)
    await settle()
    expect(await db.habitChecks.count()).toBe(0)
    const dels = (await db.outbox.toArray()).map((e) => `${e.op} ${e.rowId}`).sort()
    expect(dels).toEqual(['delete legacy-a', 'delete legacy-b'])
  })

  it('a pull collapses a dead-lettered local duplicate onto the server copy', async () => {
    // Before this fix: device B's random-id check was refused with 23505 and
    // dead-lettered, so it stayed next to the server's row forever.
    const server = check(checkId('h1', DAY), 5)
    fake.remote.habit_checks = [checkRow(server)]
    await db.habitChecks.put(check('legacy', 1))
    await db.outbox.add({
      table: 'habit_checks',
      op: 'upsert',
      rowId: 'legacy',
      payload: check('legacy'),
      ts: 1,
      dead: 1,
      tries: 1,
    })
    await sync.syncNow()
    await settle()
    expect((await db.habitChecks.toArray()).map((c) => c.id)).toEqual([server.id])
    expect(await db.outbox.count()).toBe(0)
    expect(sync.getStatus().dead).toBe(0)
  })

  it('dedupeChecks keeps the deterministic id when no copy is on the server yet', async () => {
    const det = check(checkId('h1', DAY), 9)
    await db.habitChecks.bulkPut([check('legacy', 1), det, { ...check('other'), day: '2026-10-07' }])
    await db.outbox.bulkAdd([
      { table: 'habit_checks', op: 'upsert', rowId: 'legacy', payload: check('legacy'), ts: 1 },
      { table: 'habit_checks', op: 'upsert', rowId: det.id, payload: det, ts: 2 },
    ])
    await dedupeChecks()
    expect((await db.habitChecks.toArray()).map((c) => c.id).sort()).toEqual([det.id, 'other'].sort())
    expect((await db.outbox.toArray()).map((e) => e.rowId)).toEqual([det.id])
  })
})

type CheckRemote = { id: string; day: string; status: string | null; note: string | null }
const remoteChecks = () => (fake.remote.habit_checks ?? []) as unknown as CheckRemote[]

describe('rest-day and missed-day reasons', () => {
  it('a rest day saves its reason locally and on the server', async () => {
    await setDayState('h1', DAY, 'skip', 'sick')
    await settle()
    expect(await db.habitChecks.get(checkId('h1', DAY))).toMatchObject({ status: 'skip', note: 'sick' })
    expect(remoteChecks().map((r) => ({ status: r.status, note: r.note }))).toEqual([{ status: 'skip', note: 'sick' }])
    expect(sync.getStatus().dead).toBe(0)
  })

  it('changing the reason replaces it; marking the day done drops it', async () => {
    await setDayState('h1', DAY, 'skip', 'sick')
    await settle()
    await setDayState('h1', DAY, 'skip', 'tired')
    await settle()
    expect(remoteChecks()[0]).toMatchObject({ status: 'skip', note: 'tired' })
    await setDayState('h1', DAY, 'done')
    await settle()
    expect(remoteChecks()).toHaveLength(1)
    expect(remoteChecks()[0]).toMatchObject({ status: null, note: null })
  })

  it('re-picking the same state keeps the reason; a new reason, a new state or an empty one drop it', async () => {
    await setRestRange('h1', DAY, DAY, 'vacation')
    await setDayState('h1', DAY, 'skip') // re-picked from a picker, no reason given
    expect(await db.habitChecks.get(checkId('h1', DAY))).toMatchObject({ status: 'skip', note: 'vacation' })
    await setDayState('h1', DAY, 'skip', 'sick')
    expect(await db.habitChecks.get(checkId('h1', DAY))).toMatchObject({ note: 'sick' })
    await setDayState('h1', DAY, 'skip', '')
    expect((await db.habitChecks.get(checkId('h1', DAY)))?.note).toBeUndefined()
    await setDayState('h1', DAY, 'fail', 'anchor')
    await setDayState('h1', DAY, 'skip')
    expect((await db.habitChecks.get(checkId('h1', DAY)))?.note).toBeUndefined()
    await settle()
    expect(remoteChecks()).toEqual([expect.objectContaining({ status: 'skip', note: null })])
  })

  it('a missed day keeps its reason too, and no reason stays empty', async () => {
    await setDayState('h1', DAY, 'fail', 'anchor')
    await setDayState('h1', '2026-10-09', 'skip')
    await settle()
    const rows = remoteChecks()
    expect(rows.find((r) => r.day === DAY)).toMatchObject({ status: 'fail', note: 'anchor' })
    expect(rows.find((r) => r.day === '2026-10-09')).toMatchObject({ status: 'skip', note: null })
  })
})

describe('vacation: a range of rest days', () => {
  it('daysInRange includes both ends, crosses months, swaps a reversed range', () => {
    expect(daysInRange('2026-10-30', '2026-11-02')).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02'])
    expect(daysInRange('2026-11-02', '2026-11-01')).toEqual(['2026-11-01', '2026-11-02'])
  })

  it('every day becomes a rest day with the reason, overwriting what was there', async () => {
    await setDayState('h1', '2026-10-09', 'done')
    await setDayState('h1', '2026-10-10', 'fail', 'anchor')
    await setRestRange('h1', '2026-10-08', '2026-10-11', 'vacation')
    await settle()
    const rows = remoteChecks().sort((a, b) => a.day.localeCompare(b.day))
    expect(rows.map((r) => [r.day, r.status, r.note])).toEqual([
      ['2026-10-08', 'skip', 'vacation'],
      ['2026-10-09', 'skip', 'vacation'],
      ['2026-10-10', 'skip', 'vacation'],
      ['2026-10-11', 'skip', 'vacation'],
    ])
    expect(sync.getStatus().dead).toBe(0)
  })

  it('a null reason clears the range, other habits and days untouched', async () => {
    await setRestRange('h1', '2026-10-08', '2026-10-11', 'vacation')
    await setDayState('h1', '2026-10-12', 'done')
    await setDayState('h2', '2026-10-09', 'done')
    await setRestRange('h1', '2026-10-08', '2026-10-11', null)
    await settle()
    expect(
      remoteChecks()
        .map((r) => r.day)
        .sort(),
    ).toEqual(['2026-10-09', '2026-10-12'])
  })

  it('refuses a range longer than the cap', async () => {
    await expect(setRestRange('h1', '2026-01-01', '2026-12-31', 'vacation')).rejects.toThrow(String(MAX_REST_RANGE))
  })
})

describe('slip counts for habits to avoid', () => {
  it('stores slips as a fail with a count, keeps the reason, and clears at zero', async () => {
    await setSlipCount('h1', DAY, 1, 'forgot')
    await setSlipCount('h1', DAY, 2)
    await settle()
    expect(await db.habitChecks.get(checkId('h1', DAY))).toMatchObject({ status: 'fail', count: 2, note: 'forgot' })
    await setSlipCount('h1', DAY, 0)
    await settle()
    expect(await db.habitChecks.count()).toBe(0)
    expect(sync.getStatus().dead).toBe(0)
  })
})

type HabitRemote = { id: string; name: string; engine: string | null }
const remoteHabits = () => (fake.remote.habits ?? []) as unknown as HabitRemote[]

describe('engine tag (EN2)', () => {
  it('round-trips a tagged and an untagged habit through the server', async () => {
    const tagged = await addHabit('Test habit A', '🅰️', { engine: 'mind' })
    const plain = await addHabit('Test habit B', '🅱️')
    await settle()
    const byId = new Map(remoteHabits().map((r) => [r.id, r]))
    expect(byId.get(tagged.id)?.engine).toBe('mind')
    expect(byId.get(plain.id)?.engine).toBeNull()

    // Pull back from the server as the source of truth.
    await db.habits.clear()
    await sync.syncNow()
    await settle()
    expect((await db.habits.get(tagged.id))?.engine).toBe('mind')
    const back = await db.habits.get(plain.id)
    expect(back).toBeDefined()
    expect(back?.engine).toBeUndefined()
  })

  it('updating can set, change and clear the engine', async () => {
    const h = await addHabit('Test habit C', '🅲')
    await updateHabit(h, h.name, h.emoji, { engine: 'money' })
    expect((await db.habits.get(h.id))?.engine).toBe('money')
    await updateHabit(h, h.name, h.emoji, { engine: undefined })
    await settle()
    expect((await db.habits.get(h.id))?.engine).toBeUndefined()
    expect(remoteHabits().find((r) => r.id === h.id)?.engine).toBeNull()
  })

  it('the writer drops an engine that is not one of the seven', async () => {
    const h = await addHabit('Test habit D', '🅳', { engine: 'hobbies' as LifeEngineKey })
    await settle()
    expect((await db.habits.get(h.id))?.engine).toBeUndefined()
    expect(remoteHabits().find((r) => r.id === h.id)?.engine).toBeNull()
  })

  it('a pulled row with an unknown engine is read as untagged', async () => {
    const row = { id: 'hx', name: 'Test habit E', emoji: '🅴', created_at: 1, engine: 'hobbies' }
    fake.remote.habits = [row]
    await sync.syncNow()
    await settle()
    expect(await db.habits.get('hx')).toMatchObject({ name: 'Test habit E' })
    expect((await db.habits.get('hx'))?.engine).toBeUndefined()
  })
})

type MeasureRemote = { id: string; measure: string | null; measure_limits: unknown; direction: string | null }
const remoteMeasure = (id: string) =>
  ((fake.remote.habits ?? []) as unknown as MeasureRemote[]).find((r) => r.id === id)

describe('app-limits measure (M1)', () => {
  it('round-trips measure + limits through the server and forces a "don\'t" habit', async () => {
    const h = await addHabit('Test habit M', '📱', {
      measure: 'app-limits',
      measureLimits: [
        { app: ' App A ', minutes: 10.4 },
        { app: 'app a', minutes: 20 }, // same app: dropped
        { app: '', minutes: 5 }, // blank: dropped
      ],
    })
    await settle()
    expect(remoteMeasure(h.id)).toMatchObject({
      measure: 'app-limits',
      measure_limits: [{ app: 'App A', minutes: 10 }],
      direction: 'avoid',
    })
    await db.habits.clear()
    await sync.syncNow()
    await settle()
    expect(await db.habits.get(h.id)).toMatchObject({
      measure: 'app-limits',
      measureLimits: [{ app: 'App A', minutes: 10 }],
      direction: 'avoid',
    })
  })

  it('a measure without a valid limit is dropped; clearing writes nulls', async () => {
    const h = await addHabit('Test habit N', '📱', { measure: 'app-limits', measureLimits: [] })
    expect((await db.habits.get(h.id))?.measure).toBeUndefined()
    await updateHabit(h, h.name, h.emoji, { measure: 'app-limits', measureLimits: [{ app: 'App B', minutes: 30 }] })
    expect((await db.habits.get(h.id))?.measure).toBe('app-limits')
    await updateHabit(h, h.name, h.emoji, {})
    await settle()
    expect((await db.habits.get(h.id))?.measureLimits).toBeUndefined()
    expect(remoteMeasure(h.id)).toMatchObject({ measure: null, measure_limits: null })
  })

  it('a pulled row with an unknown measure or a malformed list is read as unmeasured', async () => {
    const rows = [
      { id: 'm1', name: 'Test habit O', emoji: '🅾', created_at: 1, measure: 'steps', measure_limits: null },
      { id: 'm2', name: 'Test habit P', emoji: '🅿', created_at: 1, measure: 'app-limits', measure_limits: 'x' },
    ]
    fake.remote.habits = rows
    await sync.syncNow()
    await settle()
    expect((await db.habits.get('m1'))?.measure).toBeUndefined()
    expect((await db.habits.get('m2'))?.measure).toBeUndefined()
  })
})

describe('meal-diary measure', () => {
  it('round-trips measure + minimum through the server as a habit to do, target kept', async () => {
    const h = await addHabit('Test habit T', '🍽', {
      measure: 'meal-diary',
      measureMealMin: 2.4,
      target: 4,
      direction: 'avoid', // forced back to "do"
      measureLimits: [{ app: 'App A', minutes: 10 }], // another kind's list: dropped
    })
    await settle()
    expect(remoteMeasure(h.id)).toMatchObject({ measure: 'meal-diary', direction: 'do', measure_limits: null })
    expect(
      ((fake.remote.habits ?? []) as unknown as { id: string; measure_meal_min: unknown }[]).find((r) => r.id === h.id),
    ).toMatchObject({ measure_meal_min: 2 })
    await db.habits.clear()
    await sync.syncNow()
    await settle()
    expect(await db.habits.get(h.id)).toMatchObject({
      measure: 'meal-diary',
      measureMealMin: 2,
      target: 4,
      direction: 'do',
    })
  })
})

describe('levels (HB1)', () => {
  type LevelRemote = { id: string; minimo: unknown; pieno: unknown; floor: string | null }
  const remoteLevels = (id: string) => ((fake.remote.habits ?? []) as unknown as LevelRemote[]).find((r) => r.id === id)
  type AmountRemote = { id: string; status: string | null; amount: number | null; count: number | null }
  const remoteAmounts = () => (fake.remote.habit_checks ?? []) as unknown as AmountRemote[]

  it('round-trips minimo and pieno through the server, cleaned; the words stay in floor', async () => {
    const h = await addHabit('Test habit L', '📖', {
      floor: 'one page',
      minimo: { value: 10.004, unit: '  pagine  ' },
      pieno: { value: 30, unit: 'pagine' },
    })
    await settle()
    expect(remoteLevels(h.id)).toMatchObject({
      minimo: { value: 10, unit: 'pagine' },
      pieno: { value: 30, unit: 'pagine' },
      floor: 'one page',
    })
    await db.habits.clear()
    await sync.syncNow()
    await settle()
    expect(await db.habits.get(h.id)).toMatchObject({
      floor: 'one page',
      minimo: { value: 10, unit: 'pagine' },
      pieno: { value: 30, unit: 'pagine' },
    })
  })

  it('drops a level without a positive value; clearing writes nulls', async () => {
    const h = await addHabit('Test habit L2', '🏃', {
      minimo: { value: 0, unit: 'min' },
      pieno: { value: 5, unit: 'x'.repeat(30) },
    })
    expect((await db.habits.get(h.id))?.minimo).toBeUndefined()
    expect((await db.habits.get(h.id))?.pieno).toEqual({ value: 5, unit: 'x'.repeat(20) })
    await updateHabit(h, h.name, h.emoji, {})
    await settle()
    expect(remoteLevels(h.id)).toMatchObject({ minimo: null, pieno: null })
  })

  it('a pulled habit without the new columns (old row) has no levels; a malformed one is ignored', async () => {
    const rows = [
      { id: 'old', name: 'Test habit O', emoji: '🅾️', created_at: 1, floor: 'two lines' },
      { id: 'bad', name: 'Test habit P', emoji: '🅿️', created_at: 1, minimo: { value: 'ten', unit: 'min' } },
    ]
    fake.remote.habits = rows
    await sync.syncNow()
    await settle()
    expect(await db.habits.get('old')).toMatchObject({ floor: 'two lines' })
    expect((await db.habits.get('old'))?.minimo).toBeUndefined()
    expect((await db.habits.get('bad'))?.minimo).toBeUndefined()
  })

  it('setDayLevel stores Minimo as floor, Pieno as no status, Over with its amount', async () => {
    const h = await addHabit('Test habit Q', '🏃', { pieno: { value: 30, unit: 'min' } })
    await setDayLevel(h.id, DAY, 'minimo')
    expect((await db.habitChecks.get(checkId(h.id, DAY)))?.status).toBe('floor')
    await setDayLevel(h.id, DAY, 'pieno')
    expect((await db.habitChecks.get(checkId(h.id, DAY)))?.status).toBeUndefined()
    await setDayLevel(h.id, DAY, 'over', 45.678)
    await settle()
    expect(await db.habitChecks.get(checkId(h.id, DAY))).toMatchObject({ status: 'over', amount: 45.68 })
    expect(remoteAmounts().find((r) => r.id === checkId(h.id, DAY))).toMatchObject({ status: 'over', amount: 45.68 })
    await setDayLevel(h.id, DAY, 'pieno')
    await settle()
    expect((await db.habitChecks.get(checkId(h.id, DAY)))?.amount).toBeUndefined()
    expect(remoteAmounts().find((r) => r.id === checkId(h.id, DAY))?.amount).toBeNull()
    await setDayLevel(h.id, DAY, null)
    expect(await db.habitChecks.count()).toBe(0)
  })

  it('Over is refused on a "don\'t" habit and on a multi-tap day not done yet', async () => {
    const avoid = await addHabit('Test habit S', '🚭', { direction: 'avoid' })
    await expect(setDayLevel(avoid.id, DAY, 'over')).rejects.toThrow(/don't/)
    expect(await db.habitChecks.count()).toBe(0)

    const multi = await addHabit('Test habit W', '💧', { perDay: 3 })
    await setDayCount(multi.id, DAY, 2)
    await expect(setDayLevel(multi.id, DAY, 'over', 4)).rejects.toThrow(/done/)
    await setDayCount(multi.id, DAY, 3)
    await setDayLevel(multi.id, DAY, 'over', 4)
    // The day keeps its taps.
    expect(await db.habitChecks.get(checkId(multi.id, DAY))).toMatchObject({ status: 'over', amount: 4, count: 3 })
  })

  it('⚡ +1 on an Over day keeps its amount and reason; a typed amount replaces the presses (HB6)', async () => {
    const h = await addHabit('Test habit HB6', '🏃', { pieno: { value: 20, unit: 'min' } })
    await setDayLevel(h.id, DAY, 'over', 45, 'gara')
    await addExtraTap(h.id, DAY, 2)
    expect(await db.habitChecks.get(checkId(h.id, DAY))).toMatchObject({
      status: 'over',
      amount: 45,
      count: 2,
      note: 'gara',
    })
    await setDayLevel(h.id, DAY, 'over', 50)
    expect((await db.habitChecks.get(checkId(h.id, DAY)))?.count).toBeUndefined()
    // Not an Over day: a plain tap count.
    await setDayLevel(h.id, DAY, 'pieno')
    await addExtraTap(h.id, DAY, 2)
    expect(await db.habitChecks.get(checkId(h.id, DAY))).toMatchObject({ count: 2 })
    expect((await db.habitChecks.get(checkId(h.id, DAY)))?.status).toBeUndefined()
  })

  it('dayLevelError: only Over has rules', () => {
    expect(dayLevelError({ direction: 'avoid' }, 'minimo', [])).toBeNull()
    expect(dayLevelError({ direction: 'avoid' }, 'over', [])).toMatch(/don't/)
    expect(dayLevelError({}, 'over', [])).toBeNull()
    expect(dayLevelError({ perDay: 2 }, 'over', [])).toMatch(/2 taps/)
    expect(dayLevelError({ perDay: 2 }, 'over', [{ count: 1 }])).toMatch(/2 taps/)
    expect(dayLevelError({ perDay: 2 }, 'over', [{ count: 2 }])).toBeNull()
    expect(dayLevelError({ perDay: 2 }, 'over', [{}])).toBeNull() // marked done by hand
    expect(dayLevelError({ perDay: 2 }, 'over', [{ status: 'over', count: 2 }])).toBeNull()
  })

  it('a pulled check reads over and its amount; an amount on another state and an unknown status are ignored', async () => {
    const rows = [
      { id: 'c1', habit_id: 'h1', day: DAY, created_at: 1, status: 'over', amount: 45 },
      { id: 'c2', habit_id: 'h2', day: DAY, created_at: 1, status: 'floor', amount: 3 },
      { id: 'c3', habit_id: 'h3', day: DAY, created_at: 1, status: 'later' },
    ]
    fake.remote.habit_checks = rows
    await sync.syncNow()
    await settle()
    expect(await db.habitChecks.get('c1')).toMatchObject({ status: 'over', amount: 45 })
    expect(await db.habitChecks.get('c2')).toMatchObject({ status: 'floor' })
    expect((await db.habitChecks.get('c2'))?.amount).toBeUndefined()
    expect((await db.habitChecks.get('c3'))?.status).toBeUndefined() // plain done
  })
})

describe('habit history (HB-AUTO B2)', () => {
  const versionsOf = async (id: string) =>
    (await db.habitVersions.where('habitId').equals(id).toArray()).sort((a, b) => a.createdAt - b.createdAt)

  it('create, grace changes (each its own row, also on the same day), archive; delete drops them', async () => {
    const h = await addHabit('Habit A', '🅰️', { direction: 'avoid', grace: 2 })
    expect((await versionsOf(h.id)).map((v) => [v.kind, v.changes])).toEqual([['create', ['Creata']]])
    // An edit on the creation day is its own row, after the create one.
    await updateHabit(h, h.name, h.emoji, { direction: 'avoid', grace: 3 })
    expect(await versionsOf(h.id)).toMatchObject([
      { kind: 'create', rules: { grace: 2 } },
      { kind: 'edit', rules: { grace: 3 }, changes: ['Tolleranza: 2 → 3 scivoloni a settimana'] },
    ])
    // A habit edited on a later day gets its own row, and so does a second edit that day.
    await db.habitVersions.where('habitId').equals(h.id).modify({ validFrom: '2026-01-01' })
    const stored = (await db.habits.get(h.id))!
    await updateHabit(stored, stored.name, stored.emoji, { direction: 'avoid', grace: 4 }, { note: 'più largo' })
    await updateHabit(stored, stored.name, stored.emoji, { direction: 'avoid', grace: 5 })
    const edits = (await versionsOf(h.id)).filter((v) => v.kind === 'edit' && v.validFrom !== '2026-01-01')
    expect(edits).toMatchObject([
      { source: 'form', changes: ['Tolleranza: 3 → 4 scivoloni a settimana'], note: 'più largo' },
      { source: 'form', changes: ['Tolleranza: 4 → 5 scivoloni a settimana'] },
    ])
    expect(edits[1]!.updatedAt).toBeGreaterThan(edits[0]!.updatedAt)
    // Saving without a change writes nothing.
    const n = (await versionsOf(h.id)).length
    await updateHabit(stored, stored.name, stored.emoji, { direction: 'avoid', grace: 5 })
    expect(await versionsOf(h.id)).toHaveLength(n)
    await setArchived((await db.habits.get(h.id))!, true)
    expect((await versionsOf(h.id)).at(-1)).toMatchObject({ kind: 'archive', changes: ['Archiviata'] })
    await settle()
    expect((fake.remote.habit_versions ?? []).length).toBe(n + 1)
    await deleteHabit((await db.habits.get(h.id))!)
    expect(await versionsOf(h.id)).toEqual([])
  })

  it('the habits import writes its rows with source import', async () => {
    const h = await addHabit('Habit B', '🅱️', {}, { source: 'import' })
    expect((await versionsOf(h.id))[0]).toMatchObject({ kind: 'create', source: 'import' })
  })
})

describe('RV9: daily use', () => {
  it('restoreDay puts a cleared day back with its amount and reason, here and in the cloud', async () => {
    const h = await addHabit('Habit A', '•', { direction: 'do', pieno: { value: 30, unit: 'min' } })
    await setDayLevel(h.id, DAY, 'over', 45, 'plan')
    const rows = await dayRows(h.id, DAY)
    await setDayState(h.id, DAY, null)
    await settle()
    expect(await dayRows(h.id, DAY)).toEqual([])
    await restoreDay(h.id, DAY, rows)
    await settle()
    expect(await dayRows(h.id, DAY)).toEqual(rows)
    expect(fake.remote.habit_checks).toHaveLength(1)
    expect(fake.remote.habit_checks?.[0]).toMatchObject({ status: 'over', amount: 45, note: 'plan' })
  })

  it('setDayLevel refuses an Over that is not more than Pieno, and writes nothing', async () => {
    const h = await addHabit('Habit A', '•', { direction: 'do', pieno: { value: 30, unit: 'min' } })
    await expect(setDayLevel(h.id, DAY, 'over', 20)).rejects.toThrow('più del Pieno')
    expect(await dayRows(h.id, DAY)).toEqual([])
  })

  it('setVerdict changes only the verdict, with its note in the history; undefined clears it', async () => {
    const h = await addHabit('Habit A', '•', { direction: 'do', target: 3, why: 'x' })
    await setVerdict(h.id, 'down', 'Month 1')
    expect(await db.habits.get(h.id)).toMatchObject({ target: 3, why: 'x', verdict: 'down' })
    await setVerdict(h.id, undefined, 'Month 1')
    expect((await db.habits.get(h.id))?.verdict).toBeUndefined()
    const notes = (await db.habitVersions.where('habitId').equals(h.id).toArray()).filter((v) => v.note === 'Month 1')
    expect(notes.map((v) => v.rules.verdict)).toEqual(expect.arrayContaining(['down', undefined]))
  })

  it('a sessions day takes a plain tick only while Notion has not sent it', async () => {
    const today = dayKey(new Date())
    const h = await addHabit('Habit A', '•', { direction: 'do', target: 3, measure: 'sessions', measureSport: 'climb' })
    await setDayState(h.id, today, 'done')
    expect(await dayRows(h.id, today)).toHaveLength(1)
    await expect(setDayState(h.id, today, 'fail')).rejects.toThrow()
    await db.lifeAutoDays.put({ id: today, data: { climb: 1 } } as never)
    await expect(setDayState(h.id, today, null)).rejects.toThrow()
  })
})

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../../test/fakeDb'
import { drain } from '../../test/drain'
import { addDays, dayKey } from '../../lib/dates'
import { addHabit, setDayState, updateHabit } from '../../lib/habitSync'
import { parseHabitsPlanJson, planHabitsImport, type HabitsPlan } from './habitsPlan'
import { habitOn, waitingOf, withHistory } from './habitVersions'
import { applyHabitsImport } from './habitsPlanApply'
import { readHabits } from './readHabitChecks'
import { FIXTURE } from './habitsPlan.fixture'

// Habits import link (EN4), applying: local-first (Dexie + outbox, signed
// out), merge onto the existing habit, idempotent, never archives, deletes or
// touches checks. Made-up habits only.

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

function plan(json: unknown = FIXTURE): HabitsPlan {
  const r = parseHabitsPlanJson(JSON.stringify(json))
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r.plan
}

async function seed() {
  const h = await addHabit('Habit test existing', '📓', { anchor: 'test anchor old', why: 'test why kept', target: 7 })
  await addHabit('Habit test other', '💧')
  await setDayState(h.id, '2026-11-01', 'done')
  return h
}

describe('a forever habit has no cycle end', () => {
  const cycle = { cycleStart: '2026-11-09', cycleEnd: '2026-12-06' }

  it('dropped on save, kept for an experiment and for a closed habit', async () => {
    expect((await addHabit('Habit test A', '🧪', { ...cycle, kind: 'forever' })).cycleEnd).toBeUndefined()
    expect((await addHabit('Habit test B', '🧪', { ...cycle, kind: 'experiment' })).cycleEnd).toBe('2026-12-06')
    expect((await addHabit('Habit test C', '🧪', { ...cycle, kind: 'forever', verdict: 'closed' })).cycleEnd).toBe(
      '2026-12-06',
    )
  })

  it('an import that turns an experiment into forever clears its end and keeps its start', async () => {
    const h = await addHabit('Habit test existing', '📓', { ...cycle, kind: 'experiment' })
    await applyHabitsImport({ ...plan(), habits: [{ name: h.name, kind: 'forever' }] })
    const after = await db.habits.get(h.id)
    expect(after).toMatchObject({ kind: 'forever', cycleStart: '2026-11-09' })
    expect(after?.cycleEnd).toBeUndefined()
  })
})

describe('applyHabitsImport', () => {
  it('creates three, updates one in place, and a second run changes nothing', async () => {
    const h = await seed()
    const checksBefore = await db.habitChecks.toArray()

    expect(await applyHabitsImport(plan())).toEqual({ created: 3, updated: 1, removed: 0 })
    const all = await db.habits.toArray()
    expect(all).toHaveLength(5)
    const a = all.find((x) => x.name === 'Habit test A')!
    expect(a).toMatchObject({ emoji: '🧪', engine: 'relationships', kind: 'experiment', target: 1, perDay: 1 })
    expect(a.cycleEnd).toBe('2026-12-06')

    const updated = await db.habits.get(h.id)
    expect(updated).toMatchObject({
      id: h.id,
      createdAt: h.createdAt,
      emoji: '📓',
      engine: 'emotions',
      anchor: 'test anchor new',
      floor: 'test floor new',
      why: 'test why kept',
      target: 7,
    })
    expect(updated?.archivedAt).toBeUndefined()
    expect(await db.habitChecks.toArray()).toEqual(checksBefore)
    expect((await db.outbox.toArray()).filter((o) => o.table === 'habits').length).toBeGreaterThanOrEqual(4)

    // Second open of the same link: every row is "no change", nothing written.
    expect(planHabitsImport(plan(), await db.habits.toArray()).map((r) => r.kind)).toEqual([
      'same',
      'same',
      'same',
      'same',
    ])
    expect(await applyHabitsImport(plan())).toEqual({ created: 0, updated: 0, removed: 0 })
    expect(await db.habits.count()).toBe(5)
  })

  it('invalid rows are skipped, the rest applies', async () => {
    const r = await applyHabitsImport(
      plan({ habits: [{ name: 'Habit test no emoji' }, { name: 'Habit test ok', emoji: '✅' }] }),
    )
    expect(r).toEqual({ created: 1, updated: 0, removed: 0 })
    expect((await db.habits.toArray()).map((h) => h.name)).toEqual(['Habit test ok'])
  })

  it('deletes a habit without checks, archives one that has some, leaves the others', async () => {
    const h = await seed()
    await addHabit('Habit test mistake', '✨')
    const r = await applyHabitsImport(
      plan({
        habits: [
          { name: 'Habit test mistake', action: 'delete' },
          { name: 'Habit test existing', action: 'delete' },
        ],
      }),
    )
    expect(r).toEqual({ created: 0, updated: 0, removed: 2 })
    expect((await db.habits.toArray()).map((x) => x.name).sort()).toEqual(['Habit test existing', 'Habit test other'])
    expect((await db.habits.get(h.id))?.archivedAt).toBeDefined()
    expect(await db.habitChecks.count()).toBe(1)
  })

  it('an action row takes only the name', () => {
    expect(parseHabitsPlanJson(JSON.stringify({ habits: [{ name: 'A', action: 'delete', target: 3 }] })).ok).toBe(false)
    expect(parseHabitsPlanJson(JSON.stringify({ habits: [{ name: 'A', action: 'erase' }] })).ok).toBe(false)
  })
})

describe('validFrom: the day the changes count from', () => {
  const today = dayKey(new Date())
  const start = addDays(today, 4)
  const targetOn = async (id: string, day: string) =>
    habitOn(withHistory((await db.habits.get(id))!, await db.habitVersions.where('habitId').equals(id).toArray()), day)
      .target

  it('keeps the old rules until that day, whatever day it is tapped', async () => {
    const h = await seed()
    await applyHabitsImport(plan({ validFrom: start, habits: [{ name: h.name, target: 4 }] }))
    expect(await targetOn(h.id, today)).toBe(7)
    expect(await targetOn(h.id, addDays(start, -1))).toBe(7)
    expect(await targetOn(h.id, start)).toBe(4)
  })

  it('a past or missing day counts from today', async () => {
    const h = await seed()
    await applyHabitsImport(plan({ validFrom: addDays(today, -3), habits: [{ name: h.name, target: 4 }] }))
    expect(await targetOn(h.id, addDays(today, -1))).toBe(7)
    expect(await targetOn(h.id, today)).toBe(4)
    await applyHabitsImport(plan({ habits: [{ name: 'Habit test other', target: 3 }] }))
    const other = (await db.habits.toArray()).find((x) => x.name === 'Habit test other')!
    expect(await targetOn(other.id, today)).toBe(3)
  })

  it('an edit by hand while the change waits is not undone on its day', async () => {
    const h = await seed()
    await applyHabitsImport(plan({ validFrom: start, habits: [{ name: h.name, target: 4 }] }))
    const now = (await db.habits.get(h.id))!
    await updateHabit(now, now.name, now.emoji, { ...now, target: 2 })
    expect(await targetOn(h.id, today)).toBe(7)
    expect(await targetOn(h.id, start)).toBe(2)
  })

  it('name, emoji, engine and words change on that day too, with nothing to tap', async () => {
    const h = await seed()
    await applyHabitsImport(
      plan({
        validFrom: start,
        habits: [
          { name: 'Habit test renamed', renamedFrom: h.name, emoji: '🆕', engine: 'career', anchor: 'new', target: 4 },
        ],
      }),
    )
    const on = async (day: string) => (await readHabits(day)).find((x) => x.id === h.id)!
    for (const day of [today, addDays(start, -1)]) {
      const shown = await on(day)
      expect(shown).toMatchObject({ name: h.name, emoji: '📓', anchor: 'test anchor old', target: 7 })
      expect(shown.engine).toBeUndefined()
      // The edit form opens on what is saved, so a save never brings the old name back.
      expect(waitingOf(shown)).toMatchObject({ name: 'Habit test renamed', emoji: '🆕', engine: 'career', target: 4 })
    }
    expect(await on(start)).toMatchObject({ name: 'Habit test renamed', emoji: '🆕', engine: 'career', target: 4 })
  })

  it('must be a date', () => {
    expect(parseHabitsPlanJson(JSON.stringify({ validFrom: '4 gennaio', habits: [{ name: 'A' }] })).ok).toBe(false)
  })
})

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'

import type { LifePlan } from './db'
import { LIFE_CAPS } from '../projects/life/model'
import {
  addDayFocus,
  addUpgrade,
  applyTicksImport,
  importWeek,
  logPlaybook,
  markTasksSent,
  removeTrackerEntry,
  removeUpgrade,
  restoreEntry,
  setCheckin,
  setFocusDone,
  setPlaybookNote,
  setSundayAnswer,
  toggleDayFocus,
  toggleFocus,
  updateUpgrade,
} from './lifeSync'

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const WEEK = '2026-09-28' // a Monday
const plan = (over: Partial<LifePlan> = {}): LifePlan => ({
  version: 1,
  week: WEEK,
  focus: [],
  rules: [],
  tasks: [],
  trackers: [],
  sundayCheck: [],
  checkins: [],
  ...over,
})
const entryOps = async () => (await db.outbox.toArray()).filter((o) => o.table === 'life_entries')

describe('importWeek', () => {
  it('stores the week keyed by its Monday and queues an upsert; a re-import replaces the plan', async () => {
    const w = await importWeek(plan({ rules: ['one'] }))
    expect(w.id).toBe(WEEK)
    await importWeek(plan({ rules: ['two'] }))
    expect(await db.lifeWeeks.count()).toBe(1)
    expect((await db.lifeWeeks.get(WEEK))?.plan.rules).toEqual(['two'])
    expect((await db.outbox.toArray()).filter((o) => o.table === 'life_weeks' && o.op === 'upsert')).toHaveLength(2)
  })

  it('rejects an invalid plan without writing anything', async () => {
    await expect(importWeek(plan({ week: '2026-09-29' }))).rejects.toThrow()
    expect(await db.lifeWeeks.count()).toBe(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('never touches existing entries', async () => {
    await setFocusDone(WEEK, 'f1', true)
    await importWeek(plan())
    expect(await db.lifeEntries.count()).toBe(1)
  })
})

describe('importWeek: retired Streaks rows', () => {
  it('leaves existing streak rows alone', async () => {
    const row = {
      id: 'streak:read',
      week: WEEK,
      kind: 'streak' as const,
      ref: 'read',
      day: '2026-10-01',
      value: { name: 'Read', days: 'd'.repeat(28), streak: 1, asOf: '2026-10-01' },
      createdAt: 1,
      updatedAt: 1,
    }
    await db.lifeEntries.put(row)
    await importWeek(plan())
    expect(await db.lifeEntries.get('streak:read')).toEqual(row)
  })
})

describe('playbook', () => {
  it('each use is a new random-id row with an optional trimmed note; the note can be edited', async () => {
    const a = await logPlaybook(WEEK, { day: '2026-09-29', note: '  worked well  ' })
    const b = await logPlaybook(WEEK)
    expect(a.id).not.toBe(b.id)
    expect(a).toMatchObject({ kind: 'playbook', ref: 'playbook', day: '2026-09-29', value: { note: 'worked well' } })
    expect(b.value).toEqual({})
    await setPlaybookNote(WEEK, b.day, 'later note')
    expect((await db.lifeEntries.get(b.id))?.value).toEqual({ note: 'later note' })
    await setPlaybookNote(WEEK, b.day, ' ')
    expect((await db.lifeEntries.get(b.id))?.value).toEqual({})
    await expect(logPlaybook(WEEK, { note: 'x'.repeat(LIFE_CAPS.playbookNote + 1) })).rejects.toThrow()
    expect(await db.lifeEntries.count()).toBe(2)
  })

  it('Undo deletes the row', async () => {
    const a = await logPlaybook(WEEK)
    await removeTrackerEntry(a.id)
    expect(await db.lifeEntries.count()).toBe(0)
  })
})

describe('upgrade list', () => {
  it('starts open and quick, ignores blank text, enforces the cap', async () => {
    expect(await addUpgrade(WEEK, '  ')).toBeNull()
    const u = await addUpgrade(WEEK, ' fix the loose door handle ')
    expect(u).toMatchObject({
      kind: 'upgrade',
      ref: 'upgrade',
      week: WEEK,
      value: { text: 'fix the loose door handle', size: 'quick', status: 'open' },
    })
    await expect(addUpgrade(WEEK, 'x'.repeat(LIFE_CAPS.upgradeText + 1))).rejects.toThrow()
    expect(await db.lifeEntries.count()).toBe(1)
  })

  it('done stamps doneAt, undo clears it, drop and size change keep one row', async () => {
    const u = (await addUpgrade(WEEK, 'loose door handle'))!
    await updateUpgrade(u, { status: 'done', doneAt: '2026-09-30' })
    const done = (await db.lifeEntries.get(u.id))!
    expect(done.value).toEqual({ text: 'loose door handle', size: 'quick', status: 'done', doneAt: '2026-09-30' })
    // Undo: back to open, no doneAt left behind.
    await updateUpgrade(done as typeof u, { status: 'open' })
    expect((await db.lifeEntries.get(u.id))?.value).toEqual({
      text: 'loose door handle',
      size: 'quick',
      status: 'open',
    })
    await updateUpgrade(u, { size: 'big' })
    await updateUpgrade((await db.lifeEntries.get(u.id)) as typeof u, { status: 'dropped' })
    expect((await db.lifeEntries.get(u.id))?.value).toMatchObject({ size: 'big', status: 'dropped' })
    expect(await db.lifeEntries.count()).toBe(1)
  })

  it('a no-op or empty text writes nothing; delete is for real', async () => {
    const u = (await addUpgrade(WEEK, 'a'))!
    const before = (await db.outbox.count()) as number
    await updateUpgrade(u, { text: ' ' })
    await updateUpgrade(u, { status: 'open' })
    expect(await db.outbox.count()).toBe(before)
    await removeUpgrade(u.id)
    expect(await db.lifeEntries.count()).toBe(0)
  })
})

describe('undo', () => {
  it('remove then restore brings back the same id', async () => {
    const u = (await addUpgrade(WEEK, 'a'))!
    await removeUpgrade(u.id)
    expect(await db.lifeEntries.count()).toBe(0)
    await restoreEntry(u)
    expect((await db.lifeEntries.get(u.id))?.ref).toBe('upgrade')
    expect((await entryOps()).map((o) => o.op)).toEqual(['upsert', 'delete', 'upsert'])
  })
})

describe('keyed entries', () => {
  it('focus uses a deterministic id, toggles in place and keeps createdAt', async () => {
    expect(await toggleFocus(WEEK, 'f1')).toBe(true)
    const id = `${WEEK}:focus:f1`
    const first = (await db.lifeEntries.get(id))!
    await new Promise((r) => setTimeout(r, 5))
    expect(await toggleFocus(WEEK, 'f1')).toBe(false)
    const second = (await db.lifeEntries.get(id))!
    expect(second.value).toEqual({ done: false })
    expect(second.createdAt).toBe(first.createdAt)
    expect(second.updatedAt).toBeGreaterThan(first.updatedAt)
    expect(await db.lifeEntries.count()).toBe(1)
  })

  it('sunday answers are stored under their key and null clears in place', async () => {
    await setSundayAnswer(WEEK, 'q1', 4)
    await setSundayAnswer(WEEK, 'q1', null)
    const row = (await db.lifeEntries.get(`${WEEK}:sunday:q1`))!
    expect(row.value).toEqual({ answer: null })
    expect(await db.lifeEntries.count()).toBe(1)
  })

  it('check-in trims the note, drops an empty one, and rejects an over-long one', async () => {
    const a = await setCheckin(WEEK, 'c1', { done: true, note: '  hi  ' })
    expect(a.id).toBe(`${WEEK}:checkin:c1`)
    expect(a.value).toEqual({ done: true, note: 'hi' })
    const b = await setCheckin(WEEK, 'c1', { done: true, note: '   ' })
    expect(b.value).toEqual({ done: true })
    await expect(
      setCheckin(WEEK, 'c1', {
        done: true,
        note: 'x'.repeat(LIFE_CAPS.checkinNote + 1),
      }),
    ).rejects.toThrow()
    expect((await db.lifeEntries.get(a.id))?.value).toEqual({ done: true })
  })

  it('markTasksSent records sends (last 10), resend appends, unsend keeps history, empty is a no-op', async () => {
    await markTasksSent(WEEK, [])
    expect(await db.outbox.count()).toBe(0)
    await markTasksSent(WEEK, ['a', 'b'])
    expect(await entryOps()).toHaveLength(2)
    for (let i = 0; i < 11; i++) await markTasksSent(WEEK, ['a'])
    const a = (await db.lifeEntries.get(`${WEEK}:sent:a`))!
    expect(a.kind === 'sent' && a.value.sends).toHaveLength(10)
    await markTasksSent(WEEK, ['a'], false)
    const after = (await db.lifeEntries.get(`${WEEK}:sent:a`))!
    expect(after.kind === 'sent' && after.value.sent).toBe(false)
    expect(after.kind === 'sent' && after.value.sends).toHaveLength(10)
    const b = (await db.lifeEntries.get(`${WEEK}:sent:b`))!
    expect(b.kind === 'sent' && b.value.sends).toHaveLength(1)
  })
})

describe("today's focus (life_day_focus)", () => {
  const DAY = '2026-10-21'
  const ops = async () => (await db.outbox.toArray()).filter((o) => o.table === 'life_day_focus')

  it('adds up to 3 lines per day into slots; the rest does not fit', async () => {
    expect(await addDayFocus(DAY, ['Esempio A', '  Esempio B ', '', 'Esempio C', 'Esempio D'])).toBe(3)
    const rows = await db.lifeDayFocus.where('day').equals(DAY).sortBy('slot')
    expect(rows.map((r) => [r.id, r.title, r.done])).toEqual([
      [`${DAY}:0`, 'Esempio A', false],
      [`${DAY}:1`, 'Esempio B', false],
      [`${DAY}:2`, 'Esempio C', false],
    ])
    expect(await addDayFocus(DAY, ['Esempio E'])).toBe(0)
    expect(await ops()).toHaveLength(3)
  })

  it('toggles a line; a missing one is null', async () => {
    await addDayFocus(DAY, ['Esempio A', 'Esempio B'])
    expect(await toggleDayFocus(`${DAY}:0`)).toBe(true)
    expect(await toggleDayFocus(`${DAY}:0`)).toBe(false)
    await toggleDayFocus(`${DAY}:0`)
    expect((await db.lifeDayFocus.get(`${DAY}:0`))?.done).toBe(true)
    expect(await toggleDayFocus(`${DAY}:9`)).toBeNull()
  })

  it('applies the ticks made in Things to open lines only, once', async () => {
    await addDayFocus(DAY, ['Esempio A', 'Esempio B', 'Esempio C'])
    await toggleDayFocus(`${DAY}:1`)
    const before = (await ops()).length
    const ticks = [
      { id: `${DAY}:0`, title: 'Esempio A', state: 'done' as const },
      { id: `${DAY}:1`, title: 'Esempio B', state: 'cancelled' as const },
      { id: `${DAY}:2`, title: 'Esempio C', state: 'cancelled' as const },
    ]
    expect(await applyTicksImport(ticks)).toBe(2)
    expect(await applyTicksImport(ticks)).toBe(0)
    const rows = await db.lifeDayFocus.where('day').equals(DAY).sortBy('slot')
    expect(rows.map((r) => [r.done, r.cancelled ?? false])).toEqual([
      [true, false],
      [true, false],
      [false, true],
    ])
    expect((await ops()).length).toBe(before + 2)
  })

  it('ticks a ⭐ of the week closed in Things, once', async () => {
    await importWeek(plan({ focus: [{ id: 'f1', title: 'Esempio' }] }))
    const ticks = [{ id: `${WEEK}:focus:f1`, title: 'Esempio', state: 'done' as const }]
    expect(await applyTicksImport(ticks)).toBe(1)
    expect(await applyTicksImport(ticks)).toBe(0)
    expect(await entryOps()).toHaveLength(1)
  })

  it('days are independent: nothing is carried over, and the week log is untouched', async () => {
    await addDayFocus('2026-10-20', ['Esempio A'])
    await addDayFocus(DAY, ['Esempio B'])
    expect((await db.lifeDayFocus.where('day').equals(DAY).toArray()).map((r) => r.title)).toEqual(['Esempio B'])
    expect(await db.lifeEntries.count()).toBe(0)
  })
})

// RV11: a week started in the app copies the latest plan, and small writes that must not lose each other.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { LifePlan } from './db'
import { addDayFocus, importWeek, logPlaybook, setCheckin, setPlaybookNote, startQuickWeek } from './lifeSync'
import { addDayLine } from '../projects/life/week/addFocusLine'

const NEXT = '2027-01-04'
const plan = (week: string, over: Partial<LifePlan> = {}): LifePlan => ({
  version: 1,
  week,
  focus: [{ id: 'f1', title: 'Old focus' }],
  rules: [`Rule of ${week}`],
  tasks: [],
  trackers: [],
  sundayCheck: [{ id: 'q1', label: 'A question', type: 'text' }],
  checkins: [],
  ...over,
})

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

describe('startQuickWeek', () => {
  it('after a gap it copies the latest earlier plan, mini habit included, without its focus', async () => {
    const playbook = { section: 'S', practice: 'P', minimo: 'm', pieno: 'p' }
    await importWeek(plan('2026-12-07'))
    await importWeek(plan('2026-12-14', { playbook }))
    await importWeek(plan('2027-01-11'))
    await startQuickWeek(NEXT)
    expect((await db.lifeWeeks.get(NEXT))?.plan).toMatchObject({ rules: ['Rule of 2026-12-14'], focus: [], playbook })
  })

  it('skips a week that was left without rules and questions', async () => {
    await importWeek(plan('2026-12-14'))
    await importWeek(plan('2026-12-28', { rules: [], sundayCheck: [] }))
    await startQuickWeek(NEXT)
    expect((await db.lifeWeeks.get(NEXT))?.plan.rules).toEqual(['Rule of 2026-12-14'])
  })

  it('works with no plan at all', async () => {
    expect(await startQuickWeek(NEXT)).toBe(true)
    expect((await db.lifeWeeks.get(NEXT))?.plan).toMatchObject({ rules: [], sundayCheck: [] })
  })
})

describe('writes that must not lose each other', () => {
  it('a check-in note and its tick saved together both stay', async () => {
    await Promise.all([setCheckin(NEXT, 'c1', { note: 'text' }), setCheckin(NEXT, 'c1', { done: true })])
    expect((await db.lifeEntries.get(`${NEXT}:checkin:c1`))?.value).toEqual({ done: true, note: 'text' })
  })

  it('a mini habit note keeps the level, and is not written on a day without a tick', async () => {
    const e = await logPlaybook(NEXT, { day: NEXT, level: 'minimo' })
    expect(await setPlaybookNote(NEXT, NEXT, 'evening')).toBe(true)
    expect((await db.lifeEntries.get(e.id))?.value).toEqual({ level: 'minimo', note: 'evening' })
    expect(await setPlaybookNote(NEXT, '2027-01-05', 'x')).toBe(false)
    expect(await db.lifeEntries.count()).toBe(1)
  })
})

describe('addDayLine', () => {
  it('says why a line was not added', async () => {
    await addDayFocus(NEXT, ['A', 'B'])
    expect(await addDayLine(NEXT, 'A')).toBe('C’è già.')
    expect(await addDayLine(NEXT, 'C')).toBe(true)
    expect(await addDayLine(NEXT, 'D')).toMatch('3 righe')
    expect(await addDayLine(NEXT, '! D')).toBe(true)
    expect(await addDayLine(NEXT, '!')).toMatch('dopo il segno')
    expect(await db.lifeDayFocus.count()).toBe(4)
  })
})

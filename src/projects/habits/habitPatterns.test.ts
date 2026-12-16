import { describe, expect, it } from 'vitest'
import type { Habit, HabitDayState } from '../../lib/db'
import { addDays } from '../../lib/dates'
import { habitStats } from './habitStats'
import { togetherRows, trendPart, weekdayPart, type OtherHabit } from './habitPatterns'
import { habitPatterns } from './habitPatterns'
import { hasPatterns } from './habitPatterns'
import { reasonRows } from './habitPatterns'

const TODAY = '2026-12-02' // a Wednesday
const START = '2026-08-01'

const habit = (extra: Partial<Habit> = {}): Habit => ({
  id: 'h',
  name: 'h',
  emoji: '✅',
  createdAt: new Date(`${START}T12:00:00`).getTime(),
  anchor: 'a',
  floor: 'f',
  why: 'w',
  ...extra,
})

type States = Map<string, HabitDayState>
/** States for every day from `from` to yesterday, from a function of the day offset. */
const build = (from: string, f: (i: number, day: string) => HabitDayState | undefined): States => {
  const m: States = new Map()
  for (let i = 0, d = from; d < TODAY; i++, d = addDays(d, 1)) {
    const st = f(i, d)
    if (st) m.set(d, st)
  }
  return m
}
const wd = (day: string) => (new Date(`${day}T12:00:00`).getDay() + 6) % 7

describe('togetherRows', () => {
  const me = habit()
  const from = addDays(TODAY, -60)
  const mine = build(from, (i) => (i % 2 === 0 ? 'done' : 'fail'))
  const other = (id: string, name: string, f: (i: number) => HabitDayState | undefined): OtherHabit => ({
    habit: habit({ id, name }),
    states: build(from, f),
  })

  it('names the habits that do clearly better when this one is done, biggest gap first', () => {
    const rows = togetherRows(
      me,
      mine,
      [
        other('a', 'Acqua', (i) => (i % 2 === 0 ? 'done' : i % 10 === 1 ? 'done' : 'fail')),
        other('c', 'Corsa', (i) => (i % 2 === 0 ? 'done' : 'fail')),
        other('n', 'Neutra', () => 'done'),
      ],
      TODAY,
    )
    expect(rows.map((r) => r.name)).toEqual(['Corsa', 'Acqua'])
    expect(rows[0]!.text).toBe('Corsa ✅ 100% (altrimenti 0%)')
  })

  it('leaves rest days out, and the other way round (worse together) is not shown', () => {
    const worse = other('w', 'W', (i) => (i % 2 === 0 ? 'fail' : 'done'))
    expect(togetherRows(me, mine, [worse], TODAY)).toEqual([])
  })

  it('keeps at most two rows', () => {
    const o = ['a', 'b', 'c'].map((id) => other(id, id, (i) => (i % 2 === 0 ? 'done' : 'fail')))
    expect(togetherRows(me, mine, o, TODAY)).toHaveLength(2)
  })

  it('stays quiet on a thin overlap', () => {
    const young = habit({ createdAt: new Date(`${addDays(TODAY, -10)}T12:00:00`).getTime() })
    const states = build(addDays(TODAY, -10), (i) => (i % 2 === 0 ? 'done' : 'fail'))
    const o: OtherHabit = { habit: young, states }
    expect(togetherRows(young, states, [o], TODAY)).toEqual([])
  })

  it('stays quiet on a gap under 20 points', () => {
    const o = other('x', 'X', (i) => (i % 2 === 0 ? (i % 10 === 0 ? 'fail' : 'done') : i % 10 === 1 ? 'fail' : 'done'))
    expect(togetherRows(me, mine, [o], TODAY)).toEqual([])
  })
})

describe('weekdayPart', () => {
  const start = addDays(TODAY, -90)
  const h = habit({ createdAt: new Date(`${start}T12:00:00`).getTime() })

  it('names the best and the worst weekday', () => {
    // Saturdays always done, Tuesdays never, the rest done every other time.
    const states = build(start, (_i, day) => {
      const w = wd(day)
      return w === 5 ? 'done' : w === 1 ? 'fail' : Number(day.slice(-2)) % 2 ? 'done' : 'fail'
    })
    const p = weekdayPart(h, states, TODAY)!
    expect(p.best).toBe(5)
    expect(p.worst).toBe(1)
    expect(p.text).toMatch(/^Meglio sabato \(100%\), peggio martedì \(0%\)/)
    expect(p.rates).toHaveLength(7)
  })

  it('a "don\'t" habit ignores days nobody logged', () => {
    const avoid = habit({ direction: 'avoid', createdAt: h.createdAt })
    const states = build(start, (_i, day) => (wd(day) === 5 ? 'fail' : wd(day) === 0 ? 'done' : undefined))
    // Only Mondays (done) and Saturdays (slip) have data: fewer than four weekdays -> quiet.
    expect(weekdayPart(avoid, states, TODAY)).toBeNull()
  })

  it('stays quiet when every weekday is alike, or with under 4 weeks of history', () => {
    const flat = build(start, () => 'done')
    expect(weekdayPart(h, flat, TODAY)).toBeNull()
    const young = habit({ createdAt: new Date(`${addDays(TODAY, -20)}T12:00:00`).getTime() })
    const states = build(addDays(TODAY, -20), (_i, day) => (wd(day) === 5 ? 'done' : 'fail'))
    expect(weekdayPart(young, states, TODAY)).toBeNull()
  })
})

describe('trendPart', () => {
  const start = addDays(TODAY, -90)
  const h = habit({ createdAt: new Date(`${start}T12:00:00`).getTime(), target: 3 })
  const run = (f: (weekFromEnd: number, day: string) => HabitDayState | undefined) => {
    const states = build(start, (_i, day) =>
      f(Math.floor((new Date(`${TODAY}T12:00:00`).getTime() - new Date(`${day}T12:00:00`).getTime()) / 6048e5), day),
    )
    return trendPart(states, habitStats(h, states, TODAY))
  }

  it('rising, falling, steady', () => {
    // Weeks counted back from today: older weeks (>= 5 back) have one done day, newer ones three.
    const up = run((w, day) => (w >= 5 ? (wd(day) === 0 ? 'done' : undefined) : wd(day) % 2 === 0 ? 'done' : undefined))
    expect(up?.direction).toBe('up')
    const down = run((w, day) =>
      w < 5 ? (wd(day) === 0 ? 'done' : undefined) : wd(day) % 2 === 0 ? 'done' : undefined,
    )
    expect(down?.direction).toBe('down')
    const flat = run((_w, day) => (wd(day) % 2 === 0 ? 'done' : undefined))
    expect(flat?.direction).toBe('steady')
    expect(flat?.weeks.length).toBeLessThanOrEqual(8)
  })

  it('stays quiet under six weeks', () => {
    const young = habit({ createdAt: new Date(`${addDays(TODAY, -28)}T12:00:00`).getTime(), target: 3 })
    const states = build(addDays(TODAY, -28), (_i, day) => (wd(day) % 2 === 0 ? 'done' : undefined))
    expect(trendPart(states, habitStats(young, states, TODAY))).toBeNull()
  })

  it('reports the 🌱 share moving, only with enough done days', () => {
    const p = run((w, day) => (wd(day) % 2 === 0 ? (w >= 5 ? 'floor' : 'done') : undefined))
    expect(p?.floor?.direction).toBe('down')
    expect(p?.floor?.text).toMatch(/^🌱 ↘ \d+% → 0%$/)
    const none = run((_w, day) => (wd(day) % 2 === 0 ? 'done' : undefined))
    expect(none?.floor).toBeNull()
  })
})

describe('restored: describe(reasonRows', () => {
  describe('reasonRows', () => {
    const states: States = new Map()
    const notes = new Map<string, string>()
    const add = (day: string, note: string, st: HabitDayState = 'fail') => {
      states.set(day, st)
      notes.set(day, note)
    }

    it('counts the reasons of failed days in the last 60 days, most first, with the usual labels', () => {
      add('2026-11-30', 'energy')
      add('2026-11-29', 'energy')
      add('2026-11-20', 'forgot')
      add('2026-11-10', 'tired', 'skip') // a rest day is not a slip
      add('2026-08-01', 'plan') // too old
      expect(reasonRows(states, notes, TODAY)).toEqual([
        { key: 'energy', label: '🔋 Energia', count: 2 },
        { key: 'forgot', label: '🫥 Dimenticato', count: 1 },
      ])
    })

    it('stays quiet under three reasons', () => {
      const s: States = new Map([['2026-11-30', 'fail']])
      expect(reasonRows(s, new Map([['2026-11-30', 'energy']]), TODAY)).toEqual([])
    })
  })
})

describe('restored: describe(habitPatterns', () => {
  describe('habitPatterns', () => {
    it('a young habit has nothing to say', () => {
      const h = habit({ createdAt: new Date(`${addDays(TODAY, -3)}T12:00:00`).getTime() })
      const states: States = new Map([[addDays(TODAY, -1), 'done']])
      const p = habitPatterns({ habit: h, states, notes: new Map(), stats: habitStats(h, states, TODAY), today: TODAY })
      expect(hasPatterns(p)).toBe(false)
    })
  })
})

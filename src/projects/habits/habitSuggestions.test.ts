import { describe, expect, it } from 'vitest'
import type { Habit, HabitDayState } from '../../lib/db'
import { habitStats } from './habitStats'
import { suggest } from './habitSuggestions'

const habit = (extra: Partial<Habit> = {}): Habit => ({
  id: 'h',
  name: 'h',
  emoji: '✅',
  createdAt: new Date('2026-09-01T12:00:00').getTime(),
  anchor: 'after dinner',
  floor: 'one line',
  why: 'because',
  ...extra,
})
const run = (h: Habit, states: Map<string, HabitDayState>, notes = new Map<string, string>(), openCount = 1) =>
  suggest({ habit: h, stats: habitStats(h, states, '2026-10-30'), states, notes, today: '2026-10-30', openCount }).map(
    (s) => s.id,
  )

describe('suggest', () => {
  it('asks for the missing pieces of the setup', () => {
    const young = habit({ anchor: '', floor: '', why: '', createdAt: new Date('2026-10-29T12:00:00').getTime() })
    expect(run(young, new Map([['2026-10-29', 'done']]))).toEqual(['no-anchor', 'no-floor', 'no-why'])
  })

  it('a gap points at the setup, not at the person', () => {
    const states = new Map<string, HabitDayState>([['2026-10-26', 'done']])
    expect(run(habit(), states)).toContain('gap')
  })

  it('a repeated reason points at its fix', () => {
    const notes = new Map([
      ['2026-10-20', 'forgot'],
      ['2026-10-22', 'forgot'],
      ['2026-10-25', 'forgot'],
    ])
    expect(run(habit(), new Map([['2026-10-29', 'done']]), notes)).toContain('reason-forgot')
  })

  it('four hit weeks in a row suggests going up; the verdict silences it', () => {
    const states = new Map<string, HabitDayState>()
    for (let d = new Date('2026-09-28T12:00:00'); d <= new Date('2026-10-30T12:00:00'); d.setDate(d.getDate() + 1)) {
      // Exactly the target a week (Mon-Wed): on target, not past it, so only go-up applies.
      if ((d.getDay() + 6) % 7 < 3) states.set(d.toISOString().slice(0, 10), 'done')
    }
    expect(run(habit({ target: 3 }), states)).toContain('go-up')
    expect(run(habit({ target: 3, verdict: 'stay' }), states)).not.toContain('go-up')
  })

  it('a weekly target that was mostly missed suggests lowering it, with a tap', () => {
    const h = habit({ target: 3 })
    const states = new Map<string, HabitDayState>([['2026-09-30', 'done']])
    const s = suggest({
      habit: h,
      stats: habitStats(h, states, '2026-10-30'),
      states,
      notes: new Map(),
      today: '2026-10-30',
      openCount: 1,
    })
    expect(s.find((x) => x.id === 'shrink-target')?.action?.patch).toEqual({ target: 2 })
  })

  it('warns about too many open habits and caps at three suggestions', () => {
    const ids = run(habit({ anchor: '', floor: '', why: '', kind: 'forever' }), new Map(), new Map(), 5)
    expect(ids).toHaveLength(3)
  })

  it('a cycle with no verdict reminds the decision', () => {
    expect(
      run(habit({ cycleStart: '2026-10-05', cycleEnd: '2026-11-01' }), new Map([['2026-10-29', 'done']])),
    ).toContain('verdict-soon')
  })

  it('a cycle past its end with no verdict asks to judge it; a verdict silences it', () => {
    const base = { cycleStart: '2026-09-01', cycleEnd: '2026-10-25' }
    const states = new Map<string, HabitDayState>([['2026-10-29', 'done']])
    expect(run(habit(base), states)).toContain('verdict-late')
    expect(run(habit({ ...base, verdict: 'stay' }), states)).not.toContain('verdict-late')
  })

  describe('levels tune themselves (HB5a)', () => {
    const TODAY = '2026-10-30'
    // The last `n` days before today: `over` Over days (amount 40), `floor` Minimo days, the rest Pieno.
    const daily = (n: number, over: number, floor: number) => {
      const states = new Map<string, HabitDayState>()
      const amounts = new Map<string, number>()
      for (let i = 0; i < n; i++) {
        const day = new Date(new Date(`${TODAY}T12:00:00`).getTime() - (i + 1) * 86400000).toISOString().slice(0, 10)
        if (i < over) {
          states.set(day, 'over')
          amounts.set(day, 40)
        } else if (i < over + floor) states.set(day, 'floor')
        else states.set(day, 'done')
      }
      return { states, amounts }
    }
    const tune = (h: Habit, states: Map<string, HabitDayState>, amounts?: Map<string, number>) =>
      suggest({
        habit: h,
        stats: habitStats(h, states, TODAY),
        states,
        notes: new Map(),
        today: TODAY,
        openCount: 1,
        amounts,
      })
    const read = habit({ pieno: { value: 30, unit: 'min' }, minimo: { value: 10, unit: 'min' } })

    it('raises Pieno to the usual Over amount at 50% Over, not below, not under 8 done days', () => {
      const { states, amounts } = daily(16, 8, 0)
      const r = tune(read, states, amounts).find((x) => x.id === 'raise-pieno')
      expect(r?.action?.patch).toEqual({ pieno: { value: 40, unit: 'min' } })
      expect(r?.text).toContain('da 30 min a 40 min')
      const below = daily(16, 7, 0)
      expect(tune(read, below.states, below.amounts).map((x) => x.id)).not.toContain('raise-pieno')
      const young = daily(7, 7, 0)
      expect(tune(read, young.states, young.amounts).map((x) => x.id)).not.toContain('raise-pieno')
    })

    it('without amounts it steps Pieno up by about 25%', () => {
      const { states } = daily(16, 8, 0)
      const r = tune(read, states).find((x) => x.id === 'raise-pieno')
      expect(r?.action?.patch).toEqual({ pieno: { value: 38, unit: 'min' } })
    })

    it('lowers Pieno halfway to Minimo at 60% Minimo; a unit mismatch gives the tip without a tap', () => {
      const { states } = daily(16, 0, 10)
      const l = tune(read, states).find((x) => x.id === 'lower-pieno')
      expect(l?.action?.patch).toEqual({ pieno: { value: 20, unit: 'min' } })
      const below = daily(16, 0, 9)
      expect(tune(read, below.states).map((x) => x.id)).not.toContain('lower-pieno')
      const mixed = habit({ pieno: { value: 30, unit: 'min' }, minimo: { value: 2, unit: 'pagine' } })
      const m = tune(mixed, states).find((x) => x.id === 'lower-pieno')
      expect(m).toBeDefined()
      expect(m?.action).toBeUndefined()
    })

    it('a multi-tap habit raises perDay from its Over taps and never lowers it here', () => {
      const h = habit({ perDay: 3, minimo: { value: 1, unit: 'tocco', scope: 'taps' } })
      const o = daily(16, 8, 0)
      for (const k of o.amounts.keys()) o.amounts.set(k, 4)
      expect(tune(h, o.states, o.amounts).find((x) => x.id === 'raise-pieno')?.action?.patch).toEqual({ perDay: 4 })
      const f = daily(16, 0, 12)
      expect(tune(h, f.states).map((x) => x.id)).not.toContain('lower-pieno')
    })

    it('avoid and measured habits get no level tips', () => {
      const { states, amounts } = daily(16, 8, 0)
      for (const h of [
        habit({ direction: 'avoid', pieno: { value: 30, unit: 'min' } }),
        habit({ measure: 'meal-diary', pieno: { value: 30, unit: 'min' } }),
      ])
        expect(tune(h, states, amounts).map((x) => x.id)).not.toContain('raise-pieno')
    })

    // Four complete weeks (Mon 2026-10-05 .. Sun 2026-11-01 is not complete: weeks end before 2026-10-26).
    const weeks = (perWeek: number[]) => {
      const states = new Map<string, HabitDayState>()
      perWeek.forEach((n, w) => {
        const monday = new Date(`2026-09-28T12:00:00`)
        monday.setDate(monday.getDate() + w * 7)
        for (let i = 0; i < n; i++) {
          const d = new Date(monday)
          d.setDate(d.getDate() + i)
          states.set(d.toISOString().slice(0, 10), 'done')
        }
      })
      return states
    }

    it('weekly: raises the target by one when 3 of 4 weeks went past it, capped at 7', () => {
      const w = tune(habit({ target: 3 }), weeks([4, 5, 4, 3]))
      expect(w.find((x) => x.id === 'raise-days')?.action?.patch).toEqual({ target: 4 })
      expect(w.map((x) => x.id)).not.toContain('go-up')
      const six = tune(habit({ target: 6 }), weeks([7, 7, 7, 7]))
      expect(six.find((x) => x.id === 'raise-days')?.action?.patch).toEqual({ target: 7 })
      expect(tune(habit({ target: 3 }), weeks([4, 3, 3, 3])).map((x) => x.id)).not.toContain('raise-days')
    })

    it('weekly: lowers the target to the days done when 3 of 4 weeks held only at the Minimo', () => {
      const h = habit({ target: 4, minimo: { value: 2, unit: 'giorni', scope: 'week' } })
      const w = tune(h, weeks([2, 2, 3, 2]))
      const l = w.find((x) => x.id === 'lower-days')
      expect(l?.action?.patch).toEqual({ target: 2, minimo: { value: 1, unit: 'giorni', scope: 'week' } })
      expect(w.map((x) => x.id)).not.toContain('go-up')
      const two = tune(h, weeks([2, 2, 4, 4]))
      expect(two.map((x) => x.id)).not.toContain('lower-days')
    })

    it('a mostly-missed week keeps shrink-target and no level tip', () => {
      const ids = tune(habit({ target: 3 }), new Map([['2026-09-30', 'done']])).map((x) => x.id)
      expect(ids).toContain('shrink-target')
      expect(ids).not.toContain('raise-days')
    })
  })
})

import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, HabitDayState } from '../../lib/db'
import { cycleWeeks, groupByCategory } from './habitCategoryGroups'
import { closedArchiveSunday, nameMatches } from './habitDeleteRules'
import { expiringHabits } from './habitExpiry'
import { backTarget, habitForRoute, storedDaysOf, storedState } from './habitRoute'
import { hasStarted } from './habitStates'
import { habitUrgency, orderToday, type Urgency } from './habitUrgency'
import type { HabitStats } from './habitStats'

describe('hasStarted', () => {
  describe('hasStarted', () => {
    it('hides a habit whose cycle starts in the future', () => {
      expect(hasStarted({}, '2026-11-01')).toBe(true)
      expect(hasStarted({ cycleStart: '2026-11-01' }, '2026-11-01')).toBe(true)
      expect(hasStarted({ cycleStart: '2026-11-02' }, '2026-11-01')).toBe(false)
    })
  })
})

describe('route', () => {
  const h = (id: string, over: Partial<Habit> = {}): Habit => ({ id, name: id, emoji: '🙂', createdAt: 1, ...over })

  describe('habit route', () => {
    it('resolves the param: loading, found (archived too), unknown', () => {
      const list = [h('a'), h('b', { archivedAt: 5 })]
      expect(habitForRoute(undefined, 'a')).toBeUndefined()
      expect(habitForRoute(list, 'a')?.id).toBe('a')
      expect(habitForRoute(list, 'b')?.id).toBe('b')
      expect(habitForRoute(list, 'zzz')).toBeNull()
      expect(habitForRoute(list, undefined)).toBeNull()
      expect(habitForRoute([], 'a')).toBeNull()
    })

    it('back goes to the opener when it is an app path, else /habits', () => {
      expect(backTarget({ from: '/life' })).toBe('/life')
      expect(backTarget(null)).toBe('/habits')
      expect(backTarget(undefined)).toBe('/habits')
      expect(backTarget({ from: 'https://evil.example' })).toBe('/habits')
      expect(backTarget({ from: '//evil.example' })).toBe('/habits')
      expect(backTarget({ from: 3 })).toBe('/habits')
    })

    it('stored days tell a marked day from a derived one', () => {
      const checks: HabitCheck[] = [
        { id: '1', habitId: 'a', day: '2026-11-20', createdAt: 1 },
        { id: '2', habitId: 'b', day: '2026-11-21', createdAt: 1 },
      ]
      const days = storedDaysOf(checks, 'a')
      expect([...days]).toEqual(['2026-11-20'])
      const states = new Map([
        ['2026-11-20', 'done' as const],
        ['2026-11-21', 'done' as const],
      ])
      expect(storedState(states, days, '2026-11-20')).toBe('done')
      expect(storedState(states, days, '2026-11-21')).toBeUndefined()
    })
  })
})

describe('deleteRules', () => {
  const h = (extra: Partial<Habit> = {}): Habit => ({
    id: 'h1',
    name: 'Habit A',
    emoji: '•',
    createdAt: 0,
    ...extra,
  })

  describe('nameMatches (delete arms only on the typed name)', () => {
    it('matches trimmed and case-insensitive, never on empty', () => {
      expect(nameMatches('Habit A', 'Habit A')).toBe(true)
      expect(nameMatches('  habit a ', 'Habit A')).toBe(true)
      expect(nameMatches('Habit', 'Habit A')).toBe(false)
      expect(nameMatches('', '')).toBe(false)
      expect(nameMatches('   ', 'Habit A')).toBe(false)
    })
    it('accents typed composed or decomposed are the same', () => {
      expect(nameMatches('Abitudine é', 'Abitudine é')).toBe(true)
    })
  })

  describe('closedArchiveSunday (archived at the /settimana of the week its cycle ends)', () => {
    it('is the Sunday of the cycle end week', () => {
      // 2026-11-18 is a Wednesday: its week ends on Sunday 2026-11-22.
      expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-18' }))).toBe('2026-11-22')
      // A cycle ending on a Sunday is archived that same Sunday.
      expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-22' }))).toBe('2026-11-22')
      // A Monday end goes to the following Sunday.
      expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-23' }))).toBe('2026-11-29')
    })
    it('is null unless closed, not archived and with a cycle end', () => {
      expect(closedArchiveSunday(h({ verdict: 'stay', cycleEnd: '2026-11-18' }))).toBeNull()
      expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-18', archivedAt: 1 }))).toBeNull()
      expect(closedArchiveSunday(h({ verdict: 'closed' }))).toBeNull()
      expect(closedArchiveSunday(h())).toBeNull()
    })
  })
})

describe('expiry', () => {
  const h = (name: string, extra: Partial<Habit> = {}): Habit => ({
    id: name,
    name,
    emoji: '•',
    createdAt: 0,
    kind: 'experiment',
    cycleStart: '2026-11-02',
    ...extra,
  })

  describe('expiringHabits', () => {
    const today = '2026-11-25'

    it('keeps cycles ending within 14 days and overdue ones without a verdict', () => {
      const out = expiringHabits(
        [
          h('far', { cycleEnd: '2026-12-10' }), // 15 days: out
          h('edge', { cycleEnd: '2026-12-09' }), // 14 days: in
          h('soon', { cycleEnd: '2026-12-06' }),
          h('late', { cycleEnd: '2026-11-20' }),
          h('judged', { cycleEnd: '2026-11-20', verdict: 'stay' }),
          h('archived', { cycleEnd: '2026-11-30', archivedAt: 1 }),
          h('forever', { kind: 'forever', cycleStart: undefined }),
        ],
        today,
      )
      expect(out.map((e) => [e.habit.name, e.left])).toEqual([
        ['late', -5],
        ['soon', 11],
        ['edge', 14],
      ])
    })
  })
})

describe('categoryGroups', () => {
  const h = (name: string, extra: Partial<Habit> = {}): Habit => ({
    id: name,
    name,
    emoji: '•',
    createdAt: new Date('2026-10-01T12:00').getTime(),
    ...extra,
  })
  const today = '2026-11-25'

  describe('groupByCategory', () => {
    it('orders engines, puts untagged last, drops empty groups and sorts each phase', () => {
      const groups = groupByCategory(
        [
          h('untagged'),
          h('mind late', { engine: 'mind', cycleEnd: '2026-12-20' }),
          h('mind soon', { engine: 'mind', cycleEnd: '2026-12-06' }),
          h('mind forever', { engine: 'mind' }),
          h('mind old', { engine: 'mind', cycleEnd: '2026-10-01', verdict: 'closed' }),
          h('mind older', { engine: 'mind', cycleEnd: '2026-09-01', verdict: 'closed' }),
          h('mind next', { engine: 'mind', cycleStart: '2026-12-07' }),
          h('body', { engine: 'physical-health' }),
        ],
        today,
      )
      expect(groups.map((g) => g.label)).toEqual(['Physical Health', 'Mind', 'Senza engine'])
      const mind = groups[1]!
      expect(mind.present.map((x) => x.name)).toEqual(['mind soon', 'mind late', 'mind forever'])
      expect(mind.past.map((x) => x.name)).toEqual(['mind old', 'mind older'])
      expect(mind.future.map((x) => x.name)).toEqual(['mind next'])
    })
  })

  describe('cycleWeeks', () => {
    it('counts complete weeks inside the cycle, up to its end; null before a full week', () => {
      // Daily habit, cycle Mon 2 Nov - Sun 15 Nov 2026, closed; first week all done, second empty.
      const states = new Map<string, HabitDayState>()
      for (let d = 2; d <= 8; d++) states.set(`2026-11-0${d}`, 'done')
      const habit = h('x', { cycleStart: '2026-11-02', cycleEnd: '2026-11-15', verdict: 'closed' })
      expect(cycleWeeks(habit, states, today)).toEqual({ hit: 1, total: 2 })
      expect(cycleWeeks(h('y', { cycleStart: '2026-11-24' }), new Map(), today)).toBeNull()
    })
  })
})

describe('urgency', () => {
  // 2026-12-02 is a Wednesday: Monday is 2026-11-30, so 5 days left incl. today.
  const WED = '2026-12-02'
  const SUN = '2026-12-06'
  type S = Pick<HabitStats, 'target' | 'week' | 'streak' | 'streakUnit' | 'gap'>
  const stats = (o: Partial<S> & { done?: number; expected?: number; hit?: boolean } = {}): S => ({
    target: o.target ?? 7,
    week: {
      start: '2026-11-30',
      done: o.done ?? 0,
      skipped: 0,
      expected: o.expected ?? o.target ?? 7,
      hit: o.hit ?? false,
      atMinimo: false,
    },
    streak: o.streak ?? 0,
    streakUnit: o.streakUnit ?? 'days',
    gap: o.gap ?? 0,
  })
  const h = (x = {}) => ({ direction: undefined, measure: undefined, ...x }) as never

  describe('habitUrgency', () => {
    it('week target needs today when needed >= days left', () => {
      const u = habitUrgency(h(), stats({ target: 3, done: 0 }), 'open', SUN)
      expect(u).toMatchObject({ group: 'risk', priority: 0, reason: 'serve oggi: 0/3, restano 1 giorno' })
      expect(habitUrgency(h(), stats({ target: 3, done: 1 }), 'open', '2026-12-05').reason).toBe(
        'serve oggi: 1/3, restano 2 giorni',
      )
    })
    it('streak of 3+ ends tonight; 2 does not', () => {
      expect(habitUrgency(h(), stats({ streak: 12 }), 'open', WED)).toMatchObject({
        group: 'risk',
        priority: 1,
        reason: 'serie di 12: finisce stasera',
      })
      expect(habitUrgency(h(), stats({ streak: 3 }), 'open', WED).group).toBe('risk')
      expect(habitUrgency(h(), stats({ streak: 2 }), 'open', WED).group).toBe('open')
    })
    it('2-day rule: empty or missed yesterday; not after a rest day or a done day', () => {
      expect(habitUrgency(h(), stats({ gap: 1 }), 'open', WED)).toMatchObject({
        group: 'risk',
        priority: 2,
        reason: 'ieri saltata: mai due volte',
      })
      expect(habitUrgency(h(), stats({ gap: 0 }), 'open', WED).group).toBe('open') // yesterday rest or done
    })
    it('a weekly habit is not flagged by the daily rules', () => {
      expect(
        habitUrgency(h(), stats({ target: 3, done: 1, gap: 1, streak: 5, streakUnit: 'weeks' }), 'open', WED).group,
      ).toBe('open')
    })
    it('avoid and measured habits are never at risk', () => {
      expect(habitUrgency(h({ direction: 'avoid' }), stats({ streak: 9, gap: 1 }), 'open', WED).group).toBe('open')
      for (const measure of ['money', 'app-limits', 'meal-diary'])
        expect(habitUrgency(h({ measure }), stats({ streak: 9, gap: 1 }), 'open', WED).group).toBe('open')
    })
    it('done, rest and missed today go to the bottom group, never at risk', () => {
      for (const st of ['done', 'floor', 'over', 'skip', 'fail'] as const)
        expect(habitUrgency(h(), stats({ streak: 9, gap: 1 }), st, WED).group).toBe('done')
    })
  })

  describe('orderToday', () => {
    const e = (id: string, group: Urgency['group'], priority = 3) => ({ id, urgency: { group, priority } })
    it('risk by priority, then open, then done, stable inside each', () => {
      const out = orderToday([
        e('d1', 'done'),
        e('o1', 'open'),
        e('r2a', 'risk', 2),
        e('o2', 'open'),
        e('r0', 'risk', 0),
        e('r2b', 'risk', 2),
        e('d2', 'done'),
      ])
      expect(out.map((x) => x.id)).toEqual(['r0', 'r2a', 'r2b', 'o1', 'o2', 'd1', 'd2'])
    })
  })
})

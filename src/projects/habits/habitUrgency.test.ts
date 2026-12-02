import { describe, expect, it } from 'vitest'
import { habitUrgency, orderToday, type Urgency } from './habitUrgency'
import type { HabitStats } from './habitStats'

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
  it('week target near-miss: needed < days left, or already hit', () => {
    expect(habitUrgency(h(), stats({ target: 3, done: 1 }), 'open', WED).group).toBe('open')
    expect(habitUrgency(h(), stats({ target: 3, done: 3, hit: true }), 'open', SUN).group).toBe('open')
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

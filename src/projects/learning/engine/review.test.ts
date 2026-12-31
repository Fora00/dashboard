import { describe, expect, it } from 'vitest'
import type { LearningCard, LearningQuizAnswer, LearningReview } from '../../../lib/db'
import {
  addDays,
  buildQueue,
  computedDue,
  DAILY_LIMIT,
  dueItems,
  freshCards,
  schedule,
  sessionPlan,
  sourcesOf,
} from './review'

const at = (day: string) => new Date(`${day}T10:00:00`).getTime()
const card = (itemId: string, day: string, courseId = 'es'): LearningCard => ({
  id: `${courseId}:m:${itemId}`,
  courseId,
  moduleId: 'm',
  itemId,
  updatedAt: at(day),
})
const quiz = (itemId: string, correct: 0 | 1, day: string): LearningQuizAnswer => ({
  id: `es:m:${itemId}`,
  courseId: 'es',
  moduleId: 'm',
  itemId,
  selected: 0,
  correct,
  updatedAt: at(day),
})
const review = (id: string, p: Partial<LearningReview>): LearningReview => {
  const [kind, courseId, moduleId, itemId] = id.split(':') as [LearningReview['kind'], string, string, string]
  return { id, kind, courseId, moduleId, itemId, step: 0, due: '2026-12-01', reviewedOn: '', updatedAt: 0, ...p }
}

describe('dates and grades', () => {
  it('adds days across month ends', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
  })
  it('again = tomorrow at step 0, hard = same interval (2 days at step 0, not the same as again), easy = next step (capped)', () => {
    expect(schedule(3, 'again', '2026-11-20')).toEqual({ step: 0, due: '2026-11-21' })
    expect(schedule(0, 'hard', '2026-11-20')).toEqual({ step: 0, due: '2026-11-22' })
    expect(schedule(2, 'hard', '2026-11-20')).toEqual({ step: 2, due: '2026-11-27' })
    expect(schedule(0, 'easy', '2026-11-20')).toEqual({ step: 1, due: '2026-11-23' })
    expect(schedule(5, 'easy', '2026-11-20')).toEqual({ step: 5, due: addDays('2026-11-20', 120) })
  })
})

describe('sources and computed due', () => {
  it('takes every known card and only the wrong quiz answers', () => {
    const s = sourcesOf([card('c1', '2026-11-20')], [quiz('q1', 0, '2026-11-20'), quiz('q2', 1, '2026-11-20')], [])
    expect(s.map((x) => x.id)).toEqual(['card:es:m:c1', 'quiz:es:m:q1'])
  })
  it('new items are due the next day; older ones are spread over the week after launch', () => {
    const [fresh] = sourcesOf([card('c1', '2026-11-20')], [], [])
    expect(computedDue(fresh!)).toBe('2026-11-21')
    const old = sourcesOf(
      Array.from({ length: 50 }, (_, i) => card(`c${i}`, '2026-10-01')),
      [],
      [],
    ).map(computedDue)
    for (const d of old) expect(d >= '2026-11-18' && d <= '2026-11-24', d).toBe(true)
    expect(new Set(old).size).toBeGreaterThan(4)
  })
})

describe('buildQueue', () => {
  const today = '2026-11-25'
  const build = (
    cards: LearningCard[],
    quizzes: LearningQuizAnswer[],
    reviews: LearningReview[],
    options?: Parameters<typeof buildQueue>[2],
    status: Parameters<typeof buildQueue>[1] = () => 'here',
  ) => buildQueue(dueItems(sourcesOf(cards, quizzes, reviews), reviews, today), status, options)

  it('keeps what is due, honours stored schedules and the daily limit', () => {
    const cards = Array.from({ length: 30 }, (_, i) => card(`c${i}`, '2026-11-20'))
    const reviews = [
      review('card:es:m:c0', { due: '2026-12-10', updatedAt: at('2026-11-22') }), // not due yet
      review('card:es:m:c1', { reviewedOn: today, due: '2026-11-28', updatedAt: at(today) }), // graded today
    ]
    const q = build(cards, [quiz('q1', 0, '2026-11-20')], reviews)
    expect(q.dueCount).toBe(29) // 31 sources - c0 - c1
    expect(q.doneToday).toBe(1)
    expect(q.items).toHaveLength(DAILY_LIMIT - 1)
    expect(q.items.map((i) => i.id)).not.toContain('card:es:m:c0')
  })
  it('ignores a stored schedule older than its source (card known again)', () => {
    const r = review('card:es:m:c1', { due: '2027-01-01', step: 4, updatedAt: at('2026-11-01') })
    expect(build([card('c1', '2026-11-24')], [], [r]).items).toMatchObject([
      { id: 'card:es:m:c1', step: 0, due: '2026-11-25' },
    ])
  })
  it('returns nothing once the limit is used up, until more are asked for', () => {
    const cards = Array.from({ length: 12 }, (_, i) => card(`c${i}`, '2026-11-20'))
    const done = Array.from({ length: DAILY_LIMIT }, (_, i) =>
      review(`card:x:m:d${i}`, { reviewedOn: today, due: '2026-12-01' }),
    )
    expect(build(cards, [], done)).toMatchObject({ items: [], dueCount: 12 })
    expect(build(cards, [], done, { limit: DAILY_LIMIT + 10 }).items).toHaveLength(10)
  })
  it('a card put off with "Non ancora" comes back, and items already seen go before new ones', () => {
    const later = review('card:es:m:late', { due: today, updatedAt: at('2026-11-24') })
    expect(build([card('new', '2026-11-20')], [], [later]).items.map((i) => i.itemId)).toEqual(['late', 'new'])
  })
  it('counts what is due in a course that is not here instead of dropping it, and filters by course', () => {
    const cards = [card('a', '2026-11-20'), card('b', '2026-11-20', 'fr'), card('x', '2026-11-20', 'ru')]
    const status = (i: { courseId: string; itemId: string }) =>
      i.courseId === 'ru' ? 'missing' : i.itemId === 'gone' ? 'gone' : 'here'
    const q = build([...cards, card('gone', '2026-11-20')], [], [], { course: 'fr' }, status)
    expect(q.items.map((i) => i.itemId)).toEqual(['b'])
    expect(q.missing).toEqual([{ courseId: 'ru', count: 1 }])
    expect(q.courses).toHaveLength(2)
  })
})

describe('"5 minuti"', () => {
  it.each([
    ['reviews fill it', { reviews: 40, fresh: 40 }, { reviews: 0, fresh: 0 }, { reviews: 15, fresh: 0 }],
    ['new cards take what is left', { reviews: 8, fresh: 40 }, { reviews: 0, fresh: 0 }, { reviews: 8, fresh: 7 }],
    ['never more than 10 new', { reviews: 0, fresh: 40 }, { reviews: 0, fresh: 4 }, { reviews: 0, fresh: 6 }],
    ['over', { reviews: 5, fresh: 40 }, { reviews: 8, fresh: 7 }, { reviews: 0, fresh: 0 }],
  ])('%s', (_, left, done, plan) => {
    expect(sessionPlan(left, done)).toEqual(plan)
  })

  it('takes cards never met, from the module last opened on, then from the start', () => {
    const course = {
      id: 'es',
      modules: ['m0', 'm', 'm2'].map((id) => ({ id, cards: [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }] })),
    }
    const state = { cards: [card('c1', '2026-11-20')], reviews: [review('card:es:m:c2', {})] }
    expect(freshCards(course, state, 'm').map((i) => `${i.moduleId}.${i.itemId}`)).toEqual([
      'm.c3',
      ...['m2.c1', 'm2.c2', 'm2.c3'],
      ...['m0.c1', 'm0.c2', 'm0.c3'],
    ])
  })
})

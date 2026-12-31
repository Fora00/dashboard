import { beforeEach, describe, expect, it } from 'vitest'
import type { LearningCard, LearningQuizAnswer, LearningReview } from '../../../lib/db'
import type { Course } from './types'
import { db, resetDb } from '../../../test/fakeDb'
import { EMPTY_STATE, READ_ITEM } from './progress'
import { VOCAB_COURSE_ID } from '../vocab/progress'
import { readLearnerStates, studyRefs } from './store'
import { describeLearningActivity, summarizeLearningWeek } from './week'

const WEEK = '2026-10-19' // a Monday
const at = (day: string) => new Date(`${day}T12:00:00`).getTime()
const mod = (id: string, n: number) => ({
  id,
  title: `Module ${id}`,
  subtitle: '',
  vault: '',
  lesson: '',
  quiz: Array.from({ length: n }, (_, i) => ({ id: `q${i}`, q: '', options: [], answer: 0, explanation: '' })),
  cards: [{ id: 'c0', front: '', back: '' }],
  practice: [],
})
const course: Course = {
  id: 'lab',
  title: 'Lab',
  emoji: '🎓',
  summary: '',
  intro: '',
  groups: [],
  modules: [mod('m1', 1), mod('m2', 2)],
}
const quiz = (moduleId: string, itemId: string, correct: 0 | 1, day: string): LearningQuizAnswer => ({
  id: `lab:${moduleId}:${itemId}`,
  courseId: 'lab',
  moduleId,
  itemId,
  selected: 0,
  correct,
  updatedAt: at(day),
})
const card = (moduleId: string, itemId: string, day: string): LearningCard => ({
  id: `lab:${moduleId}:${itemId}`,
  courseId: 'lab',
  moduleId,
  itemId,
  updatedAt: at(day),
})
const state = (quiz: LearningQuizAnswer[], cards: LearningCard[]) => new Map([['lab', { ...EMPTY_STATE, quiz, cards }]])

describe('summarizeLearningWeek', () => {
  it("counts only the week's activity, but progress is overall", () => {
    const s = summarizeLearningWeek(
      [course],
      state(
        [quiz('m1', 'q0', 1, '2026-10-20'), quiz('m2', 'q0', 0, '2026-10-21'), quiz('m2', 'q1', 1, '2026-10-12')],
        [card('m1', 'c0', '2026-10-20')],
      ),
      WEEK,
    )
    const c = s.courses[0]!
    expect(s.active).toBe(true)
    expect(c).toMatchObject({ quiz: 2, quizCorrect: 1, cards: 1, practice: 0, done: 3, total: 5 })
    expect(c.days).toEqual(['2026-10-20', '2026-10-21'])
    expect(c.percent).toBe(60)
    expect(describeLearningActivity(c)).toBe('2 quiz (1 right) · 1 card')
  })

  it('without the course content the activity still counts, and the progress is unknown, not 0', () => {
    const s = summarizeLearningWeek(
      [{ id: 'lab', title: 'Lab', emoji: '🎓' }],
      state([quiz('m1', 'q0', 1, '2026-10-20')], []),
      WEEK,
    )
    expect(s.active).toBe(true)
    expect(s.courses[0]).toMatchObject({ quiz: 1, percent: null, total: null, next: null })
  })

  it('points to the first unfinished module; none when everything is done', () => {
    const none = summarizeLearningWeek([course], state([], []), WEEK)
    expect(none.active).toBe(false)
    expect(none.courses[0]!.next).toMatchObject({ moduleId: 'm1', percent: 0 })
    expect(describeLearningActivity(none.courses[0]!)).toBe('nothing this week')
    const all = summarizeLearningWeek(
      [course],
      state(
        [quiz('m1', 'q0', 1, '2026-10-12'), quiz('m2', 'q0', 1, '2026-10-12'), quiz('m2', 'q1', 1, '2026-10-12')],
        [card('m1', 'c0', '2026-10-12'), card('m2', 'c0', '2026-10-12')],
      ),
      WEEK,
    )
    expect(all.courses[0]!.next).toBeNull()
    expect(all.courses[0]!.percent).toBe(100)
  })
})

// The reader and the count together, from the stored rows: what Life shows is what Learning has.
describe('the week from the stored rows', () => {
  beforeEach(resetDb)
  const row = (courseId: string, itemId: string, day: string) => ({
    id: `${courseId}:m:${itemId}`,
    courseId,
    moduleId: 'm',
    itemId,
    updatedAt: at(day),
  })
  const review = (kind: 'card' | 'quiz', courseId: string, itemId: string, day: string): LearningReview => ({
    ...row(courseId, itemId, day),
    id: `${kind}:${courseId}:m:${itemId}`,
    kind,
    step: 0,
    due: '2026-12-01',
    reviewedOn: day,
  })

  it('counts ticks, Ripasso and Vocabolario, each item once, and a lesson read as nothing', async () => {
    await db.learningPractice.bulkPut([
      { ...row('disegno', 'p1', '2026-10-20'), done: 1, notes: '' },
      { ...row('disegno', 'p3', '2026-10-20'), done: 0, notes: 'only notes' },
      { ...row('disegno', READ_ITEM, '2026-10-24'), done: 1, notes: '' }, // "Letta ✓"
    ])
    await db.learningChecks.bulkPut([
      { ...row('disegno', 'p1', '2026-10-20'), checked: [0] }, // the same exercise
      { ...row('disegno', 'p2', '2026-10-22'), checked: [1] },
      { ...row('disegno', 'p4', '2026-10-22'), checked: [] },
    ])
    await db.learningQuiz.put({ ...row('disegno', 'q1', '2026-10-21'), selected: 10, correct: 1 })
    await db.learningCards.bulkPut([row(VOCAB_COURSE_ID, 'pane.es', '2026-10-19')])
    await db.learningReviews.bulkPut([
      review('quiz', 'disegno', 'q1', '2026-10-21'), // answered right in Ripasso: already the quiz row
      review('card', 'disegno', 'c1', '2026-10-25'),
      review('card', 'disegno', 'c2', '2026-10-26'), // the week after
      review('card', VOCAB_COURSE_ID, 'uno.es', '2026-10-19'),
    ])
    const states = await readLearnerStates()
    const { active, courses } = summarizeLearningWeek(
      studyRefs().filter((c) => states.has(c.id)),
      states,
      WEEK,
    )
    expect(active).toBe(true)
    expect(courses).toMatchObject([
      {
        courseId: 'disegno',
        quiz: 1,
        cards: 0,
        practice: 2,
        reviews: 1,
        days: ['2026-10-20', '2026-10-21', '2026-10-22', '2026-10-25'],
      },
      { courseId: VOCAB_COURSE_ID, noProgress: true, cards: 1, reviews: 1, days: ['2026-10-19'] },
    ])
  })
})

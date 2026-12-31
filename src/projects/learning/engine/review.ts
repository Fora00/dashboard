// Ripasso: one daily review queue across every course and Vocabolario (owner, 2026-11-17).
// Pure (no Dexie): the page feeds it the stored rows. What comes back:
//   - every KNOWN flashcard (learningCards rows: course cards and Vocabolario words),
//   - every flashcard answered "Non ancora" (a learningReviews row with no known card), and
//   - every quiz question answered WRONG (learningQuiz rows with correct 0) until it is answered right.
// Grades: "Di nuovo" back to tomorrow, "Difficile" repeats the current interval (two days at the first step, where it
// would be tomorrow too), "Facile" moves one step on.
// A learningReviews row exists only once the item has been graded or put off with "Non ancora"; until then (or when the source row is newer,
// e.g. a card marked known again) the due date is computed: the day after the source, and for items that were
// already there when Ripasso arrived, spread over the following week so day one is not a wall.
import type { LearningCard, LearningQuizAnswer, LearningReview } from '../../../lib/db'
import { addDays, dayKey } from '../../../lib/dates'
import { fnv1a } from '../../../lib/hash'
import { itemKey } from './progress'

/** Days until the next review, by step. MAX_STEP MUST match the check on learning_reviews.step. */
export const INTERVALS = [1, 3, 7, 21, 60, 120] as const
export const MAX_STEP = INTERVALS.length - 1
export const DAILY_LIMIT = 15
/** Items whose source row is older than this day are spread over the week after it. */
export const LAUNCH_DAY = '2026-11-17'

export type ReviewKind = LearningReview['kind']
export type Grade = 'again' | 'hard' | 'easy'

export const reviewId = (kind: ReviewKind, courseId: string, moduleId: string, itemId: string) =>
  `${kind}:${courseId}:${moduleId}:${itemId}`

/** 'YYYY-MM-DD' + n days (local calendar, DST-safe). */
export { addDays }

function nextStep(step: number, grade: Grade): { step: number; days: number } {
  if (grade === 'again') return { step: 0, days: 1 }
  const s = Math.min(grade === 'hard' ? step : step + 1, MAX_STEP)
  return { step: s, days: s === 0 ? 2 : INTERVALS[s]! }
}

/** Next step and due day after a grade given today. */
export function schedule(step: number, grade: Grade, today: string): { step: number; due: string } {
  const next = nextStep(step, grade)
  return { step: next.step, due: addDays(today, next.days) }
}

/** Days the button would push the item out (for the labels). */
export const gradeDays = (step: number, grade: Grade): number => nextStep(step, grade).days

export interface ReviewSource {
  id: string
  kind: ReviewKind
  courseId: string
  moduleId: string
  itemId: string
  updatedAt: number
}

/** Items that belong in Ripasso: known cards, wrong quiz answers, and cards put off with "Non ancora". */
export function sourcesOf(
  cards: readonly LearningCard[],
  quiz: readonly LearningQuizAnswer[],
  reviews: readonly LearningReview[],
): ReviewSource[] {
  const src = (kind: ReviewKind, r: LearningCard | LearningQuizAnswer | LearningReview): ReviewSource => ({
    id: reviewId(kind, r.courseId, r.moduleId, r.itemId),
    kind,
    courseId: r.courseId,
    moduleId: r.moduleId,
    itemId: r.itemId,
    updatedAt: r.updatedAt,
  })
  const known = cards.map((c) => src('card', c))
  const ids = new Set(known.map((s) => s.id))
  return [
    ...known,
    ...quiz.filter((q) => q.correct !== 1).map((q) => src('quiz', q)),
    ...reviews.filter((r) => r.kind === 'card' && !ids.has(r.id)).map((r) => src('card', r)),
  ]
}

/** Due day of an item never graded (or re-added after its last grading). */
export function computedDue(s: ReviewSource): string {
  const day = dayKey(new Date(s.updatedAt))
  return day < LAUNCH_DAY ? addDays(LAUNCH_DAY, 1 + (fnv1a(s.id) % 7)) : addDays(day, 1)
}

export interface QueueItem extends ReviewSource {
  step: number
  due: string
  /** It already has a schedule (graded, or put off with "Non ancora"): it comes before the items never seen here. */
  seen: boolean
}

export interface Due {
  /** Everything due today or earlier: already seen items first, then new ones, oldest due day first in each. */
  due: QueueItem[]
  /** Graded today, across devices. */
  doneToday: number
}

export function dueItems(sources: readonly ReviewSource[], reviews: readonly LearningReview[], today: string): Due {
  const byId = new Map(reviews.map((r) => [r.id, r]))
  const due: QueueItem[] = []
  for (const s of sources) {
    const r = byId.get(s.id)
    // A source newer than its last grading (card known again, quiz wrong again) starts over.
    const live = r && r.updatedAt >= s.updatedAt ? r : undefined
    const day = live?.due ?? computedDue(s)
    if (day <= today) due.push({ ...s, step: live?.step ?? 0, due: day, seen: live !== undefined })
  }
  due.sort(
    (a, b) =>
      Number(b.seen) - Number(a.seen) ||
      (a.due < b.due ? -1 : a.due > b.due ? 1 : fnv1a(a.id + today) - fnv1a(b.id + today)),
  )
  return { due, doneToday: reviews.filter((r) => r.reviewedOn === today).length }
}

/** Can the item be shown? 'missing' = its course is not on this device; 'gone' = the content no longer has it. */
export type ContentStatus = 'here' | 'missing' | 'gone'

export interface CourseCount {
  courseId: string
  count: number
}

export interface Queue {
  /** What to review now, in order (at most what is left of today's limit). */
  items: QueueItem[]
  /** Everything due that can be shown, in the chosen course (may exceed the limit). */
  dueCount: number
  doneToday: number
  limit: number
  /** Due and shown here, by course (whatever course is chosen). */
  courses: CourseCount[]
  /** Due, but in courses that are not on this device: to be said, never hidden. */
  missing: CourseCount[]
}

const countByCourse = (items: readonly QueueItem[]): CourseCount[] => {
  const n = new Map<string, number>()
  for (const i of items) n.set(i.courseId, (n.get(i.courseId) ?? 0) + 1)
  return [...n].map(([courseId, count]) => ({ courseId, count }))
}

export function buildQueue(
  { due, doneToday }: Due,
  statusOf: (i: QueueItem) => ContentStatus,
  { limit = DAILY_LIMIT, course = null }: { limit?: number | undefined; course?: string | null | undefined } = {},
): Queue {
  const here: QueueItem[] = []
  const missing: QueueItem[] = []
  for (const i of due) {
    const status = statusOf(i)
    if (status === 'here') here.push(i)
    else if (status === 'missing') missing.push(i)
  }
  const chosen = course ? here.filter((i) => i.courseId === course) : here
  return {
    items: chosen.slice(0, Math.max(0, limit - doneToday)),
    dueCount: chosen.length,
    doneToday,
    limit,
    courses: countByCourse(here),
    missing: countByCourse(missing),
  }
}

// --- "5 minuti": what is due first, then new cards ---------------------------------------------

/** Items in one "5 minuti" (about 20 seconds each), and how many of them may be new cards. */
export const SESSION_ITEMS = 15
export const SESSION_NEW = 10

/** How many reviews and new cards are still to come in this session, given what it already did. */
export function sessionPlan(
  left: { reviews: number; fresh: number },
  done: { reviews: number; fresh: number },
): { reviews: number; fresh: number } {
  const room = Math.max(0, SESSION_ITEMS - done.reviews - done.fresh)
  const reviews = Math.min(left.reviews, room)
  return { reviews, fresh: Math.max(0, Math.min(left.fresh, SESSION_NEW - done.fresh, room - reviews)) }
}

/**
 * The course's cards never met (not known, no schedule), from the module last opened to the end of the course, then
 * from its start.
 */
export function freshCards(
  course: { id: string; modules: readonly { id: string; cards: readonly { id: string }[] }[] },
  state: { cards: readonly LearningCard[]; reviews: readonly LearningReview[] },
  fromModule: string,
): QueueItem[] {
  const known = new Set(state.cards.map((c) => c.id))
  const met = new Set(state.reviews.map((r) => r.id))
  const at = Math.max(
    0,
    course.modules.findIndex((m) => m.id === fromModule),
  )
  return [...course.modules.slice(at), ...course.modules.slice(0, at)].flatMap((m) =>
    m.cards
      .filter((c) => !known.has(itemKey(course.id, m.id, c.id)) && !met.has(reviewId('card', course.id, m.id, c.id)))
      .map((c) => ({
        id: reviewId('card', course.id, m.id, c.id),
        kind: 'card' as const,
        courseId: course.id,
        moduleId: m.id,
        itemId: c.id,
        updatedAt: 0,
        step: 0,
        due: '',
        seen: false,
      })),
  )
}

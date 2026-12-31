import { dayKey, weekDays } from '../../../lib/dates.ts'
import { courseProgress, EMPTY_STATE, moduleProgress, type LearnerState } from './progress.ts'
import type { Course } from './types.ts'

// What was studied in a week: the one count, shown by Life (week screen and /settimana export). Pure: callers pass
// the courses and the learner's rows as read by engine/store.ts (any week; only rows touched in the week count).
// A row keeps only its latest date, so an item reviewed again later leaves the older week.
// `.ts` imports: Life's model, which re-exports this, also runs in Node scripts.

export interface LearningCourseWeek {
  courseId: string
  title: string
  emoji: string
  /** Nothing to show as a percentage, ever (Vocabolario); otherwise a null percent means "content not here". */
  noProgress: boolean
  /** Overall progress now (items done / total), whatever the week; null when the course content is not here. */
  percent: number | null
  done: number | null
  total: number | null
  /** Activity inside the week: quiz answers, cards marked known, exercises done or ticked, and items reviewed. */
  quiz: number
  quizCorrect: number
  cards: number
  practice: number
  /** Items seen again in Ripasso, or put off to tomorrow, and not counted above. */
  reviews: number
  /** Distinct days with activity, ascending. */
  days: string[]
  /** The first module (course order) not finished yet; null when all are done (or the content is not here). */
  next: { moduleId: string; title: string; percent: number } | null
}

export interface LearningWeek {
  courses: LearningCourseWeek[]
  /** Any activity in the week, across courses. */
  active: boolean
}

/**
 * A course, or only its name when its content is not loaded. `noProgress`: there is no percentage to show at all
 * (Vocabolario: how much there is to know depends on the languages chosen).
 */
export type LearningCourseRef =
  | Course
  | { id: string; title: string; emoji: string; modules?: undefined; noProgress?: boolean }

/** The rows of one course that were touched in the week, each item once. */
function activityIn(state: LearnerState, week: string) {
  const days = new Set(weekDays(week))
  const inWeek = (r: { updatedAt: number }) => days.has(dayKey(new Date(r.updatedAt)))
  const quiz = state.quiz.filter(inWeek)
  const cards = state.cards.filter(inWeek)
  // An exercise counts once, whether it was marked done, had its criteria ticked, or both.
  const exercises = [
    ...state.practice.filter((r) => r.done === 1 && inWeek(r)),
    ...state.checks.filter((r) => r.checked.length > 0 && inWeek(r)),
  ]
  // A question or card already counted above (answered right in Ripasso, marked known) is not a second item.
  const counted = new Set([...quiz.map((r) => `quiz:${r.id}`), ...cards.map((r) => `card:${r.id}`)])
  const reviews = state.reviews.filter((r) => inWeek(r) && !counted.has(r.id))
  return {
    quiz: quiz.length,
    quizCorrect: quiz.filter((r) => r.correct === 1).length,
    cards: cards.length,
    practice: new Set(exercises.map((r) => r.id)).size,
    reviews: reviews.length,
    days: [...new Set([...quiz, ...cards, ...exercises, ...reviews].map((r) => dayKey(new Date(r.updatedAt))))].sort(),
  }
}

/** Anything done in this course during the week. */
export const learningActiveIn = (state: LearnerState, week: string): boolean => activityIn(state, week).days.length > 0

export function summarizeLearningWeek(
  courses: readonly LearningCourseRef[],
  states: ReadonlyMap<string, LearnerState>,
  week: string,
): LearningWeek {
  const out = courses.map((course): LearningCourseWeek => {
    const state = states.get(course.id) ?? { ...EMPTY_STATE, reviews: [] }
    const p = course.modules ? courseProgress(course, state) : null
    const nextModule = course.modules?.find((m) => {
      const mp = moduleProgress(course.id, m, state)
      return mp.total > 0 && mp.percent < 100
    })
    return {
      courseId: course.id,
      title: course.title,
      emoji: course.emoji,
      noProgress: !course.modules && course.noProgress === true,
      percent: p?.percent ?? null,
      done: p?.done ?? null,
      total: p?.total ?? null,
      ...activityIn(state, week),
      next: nextModule
        ? {
            moduleId: nextModule.id,
            title: nextModule.title,
            percent: moduleProgress(course.id, nextModule, state).percent,
          }
        : null,
    }
  })
  return { courses: out, active: out.some((c) => c.days.length > 0) }
}

/** "3 quiz (2 right) · 5 cards · 1 practice", or "nothing this week". */
export function describeLearningActivity(c: LearningCourseWeek): string {
  const parts = [
    c.quiz ? `${c.quiz} quiz (${c.quizCorrect} right)` : null,
    c.cards ? `${c.cards} card${c.cards === 1 ? '' : 's'}` : null,
    c.practice ? `${c.practice} practice` : null,
    c.reviews ? `${c.reviews} reviewed` : null,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'nothing this week'
}

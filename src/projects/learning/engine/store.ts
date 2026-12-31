// Reading the learner's state: pages use useLiveQuery over Dexie and mutate only
// through src/lib/learningSync.ts (which also queues the cloud sync: quiz, cards,
// practice, checklist ticks, position, reviews), or src/lib/learningLocal.ts for
// the photo diary (sketches), which stays on the device. learningLocal.ts also
// re-exports the checklist writers for older callers; they are synced.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import type { LearningPosition } from '../../../lib/db'
import { courseMetas, loadedCourse } from '../courses/registry'
import { visibleRows, VOCAB_ITEM, type CourseAccess } from './access'
import { EMPTY_STATE, READ_ITEM, type LearnerState } from './progress'
import type { LearningCourseRef } from './week'

/**
 * Everything the learner did, by course (Vocabolario included), or in one course only. THE reader of the learner's
 * rows: the course pages use it and so does Life, so the two can never count differently.
 */
export async function readLearnerStates(courseId?: string): Promise<Map<string, LearnerState>> {
  const [quiz, cards, practice, checks, reviews] = await Promise.all([
    courseId ? db.learningQuiz.where('courseId').equals(courseId).toArray() : db.learningQuiz.toArray(),
    courseId ? db.learningCards.where('courseId').equals(courseId).toArray() : db.learningCards.toArray(),
    courseId ? db.learningPractice.where('courseId').equals(courseId).toArray() : db.learningPractice.toArray(),
    courseId ? db.learningChecks.where('courseId').equals(courseId).toArray() : db.learningChecks.toArray(),
    courseId ? db.learningReviews.where('courseId').equals(courseId).toArray() : db.learningReviews.toArray(),
  ])
  const out = new Map<string, Omit<LearnerState, 'read'> & { read: Set<string> }>()
  const of = (id: string) => {
    let s = out.get(id)
    if (!s) out.set(id, (s = { quiz: [], cards: [], practice: [], checks: [], reviews: [], read: new Set() }))
    return s
  }
  for (const r of quiz) of(r.courseId).quiz.push(r)
  for (const r of cards) of(r.courseId).cards.push(r)
  for (const r of practice)
    if (r.itemId === READ_ITEM) of(r.courseId).read.add(r.moduleId)
    else of(r.courseId).practice.push(r)
  for (const r of checks) of(r.courseId).checks.push(r)
  for (const r of reviews) of(r.courseId).reviews.push(r)
  return out
}

/** What can be studied, for summarizeLearningWeek: each course (its name only until loaded), then Vocabolario. */
export const studyRefs = (): LearningCourseRef[] => [
  ...courseMetas.map((m) => loadedCourse(m.id) ?? { id: m.id, title: m.title, emoji: m.emoji }),
  { ...VOCAB_ITEM, noProgress: true },
]

/** Live state of one course; `undefined` while the first read is loading. */
export function useCourseState(courseId: string): LearnerState | undefined {
  return useLiveQuery(async () => (await readLearnerStates(courseId)).get(courseId) ?? EMPTY_STATE, [courseId])
}

/** The module last opened in any visible course (synced); undefined while loading, null when there is none. */
export function useLastPosition(access: CourseAccess | undefined): LearningPosition | null | undefined {
  return useLiveQuery(async () => {
    if (!access) return undefined
    const known = new Set(courseMetas.map((m) => m.id))
    const all = visibleRows(access, await db.learningPosition.toArray()).filter((p) => known.has(p.courseId))
    return all.sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null
  }, [access])
}

/** Where the learner left off in a course (synced across devices); undefined until read or if never opened. */
export function useResume(courseId: string): LearningPosition | undefined {
  return useLiveQuery(() => db.learningPosition.get(courseId), [courseId])
}

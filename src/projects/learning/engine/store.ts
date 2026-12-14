// Reading the learner's state: pages use useLiveQuery over Dexie and mutate only
// through src/lib/learningSync.ts (which also queues the cloud sync: quiz, cards,
// practice, checklist ticks, position, reviews), or src/lib/learningLocal.ts for
// the photo diary (sketches), which stays on the device. learningLocal.ts also
// re-exports the checklist writers for older callers; they are synced.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import type { LearningPosition } from '../../../lib/db'
import type { CourseState } from './progress'

/** Live state of one course; `undefined` while the first read is loading. */
export function useCourseState(courseId: string): CourseState | undefined {
  return useLiveQuery(async () => {
    const [quiz, cards, practice, checks] = await Promise.all([
      db.learningQuiz.where('courseId').equals(courseId).toArray(),
      db.learningCards.where('courseId').equals(courseId).toArray(),
      db.learningPractice.where('courseId').equals(courseId).toArray(),
      db.learningChecks.where('courseId').equals(courseId).toArray(),
    ])
    return { quiz, cards, practice, checks }
  }, [courseId])
}

/** Where the learner left off in a course (synced across devices); undefined until read or if never opened. */
export function useResume(courseId: string): LearningPosition | undefined {
  return useLiveQuery(() => db.learningPosition.get(courseId), [courseId])
}

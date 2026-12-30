import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { courseMetas, loadCourse, loadedCourse } from '../../learning/courses/registry'
import type { CourseState } from '../../learning/engine/progress'
import { learningActiveIn, summarizeLearningWeek, type LearningWeek } from '../model'

// The week's study for Life. The activity comes from the learner's own rows, so it needs no course content;
// only the overall progress does, and only the courses asked for are loaded (each is a big chunk):
//   none    the live week's row, a count;
//   moved   a past week, which shows the progress of the courses that moved;
//   started the export, every course with at least one row.
// A course that can't be loaded (offline, never opened here) has no progress (null), never a partial number.

export type LearningLoad = 'none' | 'moved' | 'started'

/** A chunk that takes longer than this counts as not available: a bad connection must not block the export. */
const LOAD_TIMEOUT_MS = 10_000

/** The week's activity in the started courses; undefined until the rows and every course asked for are settled. */
export function useWeekLearning(week: string, load: LearningLoad): LearningWeek | undefined {
  const states = useLiveQuery(async () => {
    const [quiz, cards, practice] = await Promise.all([
      db.learningQuiz.toArray(),
      db.learningCards.toArray(),
      db.learningPractice.toArray(),
    ])
    const out = new Map<string, CourseState>()
    for (const { id } of courseMetas) {
      const s = {
        quiz: quiz.filter((r) => r.courseId === id),
        cards: cards.filter((r) => r.courseId === id),
        practice: practice.filter((r) => r.courseId === id),
      }
      if (s.quiz.length || s.cards.length || s.practice.length) out.set(id, s)
    }
    return out
  }, [])
  const wanted = useMemo(
    () =>
      !states
        ? null
        : [...states]
            .filter(([, s]) => load === 'started' || (load === 'moved' && learningActiveIn(s, week)))
            .map(([id]) => id)
            .join(','),
    [states, load, week],
  )
  const [settled, setSettled] = useState<string | null>(null)
  useEffect(() => {
    if (!wanted) return
    let live = true
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, LOAD_TIMEOUT_MS))
    const all = Promise.all(wanted.split(',').map((id) => loadCourse(id).catch(() => undefined)))
    void Promise.race([all, timeout]).then(() => {
      if (live) setSettled(wanted)
    })
    return () => {
      live = false
    }
  }, [wanted])
  return useMemo(() => {
    if (!states || wanted === null || (wanted !== '' && settled !== wanted)) return undefined
    const courses = courseMetas
      .filter((m) => states.has(m.id))
      .map((m) => loadedCourse(m.id) ?? { id: m.id, title: m.title, emoji: m.emoji })
    return summarizeLearningWeek(courses, states, week)
  }, [states, wanted, settled, week])
}

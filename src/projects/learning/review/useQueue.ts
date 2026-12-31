// Everything due in Ripasso, live from Dexie (what can be shown of it: ./content.tsx).
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '../../../lib/db'
import { dueItems, sourcesOf, type Due } from '../engine/review'
import { visibleRows, type CourseAccess } from '../engine/access'

/**
 * What is due on `today`; `undefined` while Dexie loads or `access` is unknown. `access` keeps only the viewer's
 * courses (rows, reviews and the daily count alike).
 */
export function useDue(today: string, access: CourseAccess | undefined): Due | undefined {
  const rows = useLiveQuery(async () => {
    const [cards, quiz, reviews] = await Promise.all([
      db.learningCards.toArray(),
      db.learningQuiz.toArray(),
      db.learningReviews.toArray(),
    ])
    return { cards, quiz, reviews }
  }, [])
  return useMemo(() => {
    if (!rows || !access) return undefined
    const reviews = visibleRows(access, rows.reviews)
    return dueItems(sourcesOf(visibleRows(access, rows.cards), visibleRows(access, rows.quiz), reviews), reviews, today)
  }, [rows, today, access])
}

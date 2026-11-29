// Live Ripasso queue from Dexie (shared by the page and the Learning home).
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { dayKey } from '../../../lib/dates'
import { db } from '../../../lib/db'
import { buildQueue, sourcesOf, type Queue, type QueueItem } from '../engine/review'
import { visibleRows, type CourseAccess } from '../engine/access'

/**
 * Live queue for `today`; `undefined` while Dexie loads or `access` is unknown. `keep` drops items whose content no
 * longer exists; `access` keeps only the viewer's courses (rows, reviews and the daily count alike).
 */
export function useQueue(
  today: string,
  access: CourseAccess | undefined,
  keep?: (i: QueueItem) => boolean,
): Queue | undefined {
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
    const sources = sourcesOf(visibleRows(access, rows.cards), visibleRows(access, rows.quiz)).filter(
      (s) => !keep || keep({ ...s, step: 0, due: '' }),
    )
    return buildQueue(sources, visibleRows(access, rows.reviews), today)
  }, [rows, today, keep, access])
}

export const today = () => dayKey(new Date())

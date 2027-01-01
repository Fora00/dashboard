// What Ripasso shows for a queue item (from loaded content) and the one filtered queue the page and the Learning
// home both count from, so the two numbers always agree.
import { useEffect, useMemo, useState } from 'react'
import { courseMetaById, loadCourse, loadedCourse } from '../courses/registry'
import { HtmlText } from '../engine/HtmlText'
import { buildQueue, type ContentStatus, type Queue, type QueueItem } from '../engine/review'
import { useDue } from './useQueue'
import { useCourseAccess } from '../../../lib/learningAccess'
import { useOnline } from '../../../lib/useOnline'
import { langLoaded, loadAllThemes, loadedWord } from '../vocab/index'
import { VOCAB_COURSE_ID } from '../vocab/progress'
import { LANG_FLAG, LANG_LABEL, LANGS, type Lang } from '../vocab/types'

// --- Content lookup -------------------------------------------------------------------------

export interface Shown {
  context: string
  front: React.ReactNode
  back?: React.ReactNode
  quiz?: { q: string; options: string[]; answer: number; explanation: string }
}

function vocabParts(i: QueueItem): { wordId: string; lang: Lang } | null {
  const dot = i.itemId.lastIndexOf('.')
  const lang = i.itemId.slice(dot + 1) as Lang
  return dot > 0 && (LANGS as readonly string[]).includes(lang) ? { wordId: i.itemId.slice(0, dot), lang } : null
}

/** What to show for an item, from content already loaded; null = content gone (or not loaded yet). */
export function lookup(i: QueueItem): Shown | null {
  if (i.courseId === VOCAB_COURSE_ID) {
    // By word id, whatever the row's moduleId: the word may have moved to another theme.
    const p = vocabParts(i)
    const found = p && loadedWord(p.wordId)
    const t = p && found?.word[p.lang]
    if (!p || !found || !t) return null
    const { word, theme } = found
    return {
      context: `🗂️ Vocabolario · ${theme.title} · ${LANG_FLAG[p.lang]} ${LANG_LABEL[p.lang]}`,
      front: (
        <>
          {word.it}{' '}
          <span className="text-base font-normal text-slate-500 dark:text-slate-400">→ {LANG_FLAG[p.lang]}</span>
        </>
      ),
      back: (
        <>
          <span className="text-xl font-medium" lang={p.lang}>
            {t.w}
          </span>{' '}
          <span className="text-slate-500 dark:text-slate-400">[{t.pron}]</span>
          {t.note && <span className="mt-2 block text-sm text-slate-600 dark:text-slate-400">{t.note}</span>}
        </>
      ),
    }
  }
  const course = loadedCourse(i.courseId)
  const mod = course?.modules.find((m) => m.id === i.moduleId)
  if (!course || !mod) return null
  const context = `${course.emoji} ${course.title} · ${mod.title}`
  if (i.kind === 'quiz') {
    const x = mod.quiz.find((y) => y.id === i.itemId)
    return x ? { context, front: <HtmlText html={x.q} />, quiz: x } : null
  }
  const c = mod.cards.find((y) => y.id === i.itemId)
  return c
    ? {
        context,
        front: <HtmlText html={c.front} />,
        back: <HtmlText html={c.back} />,
      }
    : null
}

/** Whether an item can be shown, now that loading its course has been tried. */
function contentStatus(i: QueueItem): ContentStatus {
  if (i.courseId === VOCAB_COURSE_ID) {
    const p = vocabParts(i)
    if (p && !langLoaded(p.lang)) return 'missing'
  } else if (courseMetaById(i.courseId) && !loadedCourse(i.courseId)) return 'missing'
  return lookup(i) ? 'here' : 'gone'
}

/** A chunk that takes longer than this counts as not here: a bad connection must not hold up the other courses. */
const LOAD_TIMEOUT_MS = 10_000

const loadContent = (id: string): Promise<unknown> =>
  id === VOCAB_COURSE_ID ? loadAllThemes() : courseMetaById(id) ? loadCourse(id) : Promise.resolve()

/** Loads the course chunks (and Vocabolario) the due items need; the ids already tried, whether they loaded or not. */
function useTriedContent(due: readonly QueueItem[] | undefined): ReadonlySet<string> {
  const online = useOnline()
  const need = useMemo(() => [...new Set((due ?? []).map((i) => i.courseId))].sort().join(','), [due])
  const [tried, setTried] = useState<ReadonlySet<string>>(new Set())
  useEffect(() => {
    if (!need) return
    let live = true
    // Always a new set, so a course that lands late (or once back online) is looked up again.
    const mark = (ids: string[]) => live && setTried((prev) => new Set([...prev, ...ids]))
    const ids = need.split(',')
    for (const id of ids)
      void loadContent(id)
        .catch(() => undefined)
        .then(() => mark([id]))
    const timer = setTimeout(() => mark(ids), LOAD_TIMEOUT_MS)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [need, online])
  return tried
}

/**
 * The Ripasso queue as the page and the Learning home both count it, so the two numbers always agree. Undefined
 * until every course needed was tried: a partial count would flash a number the page then disagrees with.
 */
export function useReviewQueue(day: string, limit?: number, course?: string | null): Queue | undefined {
  const due = useDue(day, useCourseAccess())
  const tried = useTriedContent(due?.due)
  return useMemo(
    () =>
      due?.due.every((i) => tried.has(i.courseId)) ? buildQueue(due, contentStatus, { limit, course }) : undefined,
    [due, tried, limit, course],
  )
}

export const missingCount = (q: Queue): number => q.missing.reduce((n, m) => n + m.count, 0)

import { useEffect, useRef } from 'react'
import { Button } from '../../../components/Button'
import { FOCUS_RING_INSET } from '../../../components/focus'
import { setLessonPlace } from '../../../lib/lessonPlace'
import { setLessonRead } from '../../../lib/learningSync'
import { headingsOf } from '../engine/html'
import { HtmlText } from '../engine/HtmlText'
import type { CourseModule } from '../engine/types'
import { ANCHOR, goToHeading } from './headings'

/** "In questa lezione": jump list from the lesson's <h3>s (buttons, not #hash links: HashRouter owns the hash). */
function JumpList({ html }: { html: string }) {
  const heads = headingsOf(html)
  if (heads.length < 3) return null
  return (
    <details className="mb-4 rounded-xl border border-slate-200 dark:border-slate-800">
      <summary className={`flex min-h-10 cursor-pointer items-center px-3 text-sm font-medium ${FOCUS_RING_INSET}`}>
        In questa lezione ({heads.length})
      </summary>
      <ol className="flex flex-col pb-2">
        {heads.map((h, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => goToHeading(i, 'smooth')}
              className={`flex min-h-10 w-full items-center px-3 text-left text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${FOCUS_RING_INSET}`}
            >
              {h}
            </button>
          </li>
        ))}
      </ol>
    </details>
  )
}

/** Index of the last heading at or above the reading line (where a jump puts it); undefined before the first. */
function headingReached(root: HTMLElement): number | undefined {
  let reached: number | undefined
  root.querySelectorAll('h3').forEach((h, i) => {
    const line = parseFloat(getComputedStyle(h).scrollMarginTop) || 0
    if (h.getBoundingClientRect().top <= line + 8) reached = i
  })
  return reached
}

/** Remembers the heading reached while reading. Only a move is written: opening the lesson at its top is not one. */
function useRememberPlace(courseId: string, moduleId: string, onMove: () => void) {
  const root = useRef<HTMLDivElement>(null)
  const moved = useRef(onMove)
  useEffect(() => {
    moved.current = onMove
  })
  useEffect(() => {
    const el = root.current
    if (!el) return
    let last = headingReached(el)
    let timer: ReturnType<typeof setTimeout> | undefined
    const save = () => {
      const now = headingReached(el)
      if (now === last) return
      last = now
      setLessonPlace(courseId, moduleId, now)
      moved.current()
    }
    const onScroll = () => {
      clearTimeout(timer)
      timer = setTimeout(save, 200)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [courseId, moduleId])
  return root
}

export function LessonTab({
  courseId,
  mod,
  read,
  onMove,
}: {
  courseId: string
  mod: CourseModule
  /** "Letta ✓"; undefined while loading. */
  read: boolean | undefined
  /** The reader reached another heading. */
  onMove: () => void
}) {
  const root = useRememberPlace(courseId, mod.id, onMove)
  return (
    <div ref={root}>
      <JumpList html={mod.lesson} />
      <HtmlText html={mod.lesson} block anchorPrefix={ANCHOR} />
      {(mod.notes || mod.notesTip) && (
        <div className="mt-6 flex flex-col gap-1 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-400">
          <strong>Dal tuo vault</strong>
          {mod.notes && (
            <ul className="flex flex-col gap-1">
              {mod.notes.map((path) => (
                <li key={path} className="wrap-anywhere">
                  {path}
                </li>
              ))}
            </ul>
          )}
          {mod.notesTip && (
            <p>
              <HtmlText html={mod.notesTip} />
            </p>
          )}
        </div>
      )}
      <div className="mt-6 flex justify-center">
        {read ? (
          <Button
            variant="ghost"
            aria-label="Letta ✓: togli il segno"
            onClick={() => void setLessonRead(courseId, mod.id, false)}
          >
            Letta ✓
          </Button>
        ) : (
          <Button
            disabled={read === undefined}
            onClick={() => {
              void setLessonRead(courseId, mod.id, true)
              setLessonPlace(courseId, mod.id, undefined) // finished: next time from the top
            }}
          >
            Segna come letta
          </Button>
        )}
      </div>
    </div>
  )
}

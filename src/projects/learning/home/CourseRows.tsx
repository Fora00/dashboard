// Compact rows: every course on the Learning home, by area (long summaries live on the course page).
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../../components/Card'
import { FOCUS_RING_INSET } from '../../../components/focus'
import { courseGroups, loadedCourse, type CourseGroupId, type CourseMeta } from '../courses/registry'
import { courseProgress } from '../engine/progress'
import { useCourseState } from '../engine/store'
import { loadAllThemes, loadedThemes, visibleThemes } from '../vocab/index'
import { VOCAB_COURSE_ID } from '../vocab/progress'
import { useAllowedLangs } from '../vocab/useAllowedLangs'
import { useVisibleCourses } from './useVisibleCourses'

/** "Spagnolo: da A1 a B2" -> name "Spagnolo", detail "da A1 a B2". */
function splitTitle(title: string): { name: string; detail: string } {
  const i = title.indexOf(':')
  return i < 0 ? { name: title, detail: '' } : { name: title.slice(0, i).trim(), detail: title.slice(i + 1).trim() }
}

const rowCls = `flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 ${FOCUS_RING_INSET}`

function CourseRow({ meta }: { meta: CourseMeta }) {
  const course = loadedCourse(meta.id)
  const state = useCourseState(meta.id)
  const percent = course && state ? courseProgress(course, state).percent : 0
  const { name, detail } = splitTitle(meta.title)
  return (
    <Link to={`/learning/${meta.id}`} className={rowCls}>
      <span className="w-7 text-center text-xl" aria-hidden>
        {meta.emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{name}</span>
        <span className="block truncate text-sm text-slate-500 dark:text-slate-400">
          {detail || `${meta.moduleCount} moduli`}
        </span>
      </span>
      <span className="flex w-12 shrink-0 flex-col items-end gap-1" aria-label={`${percent}% completato`}>
        <span className="text-sm text-slate-500 tabular-nums">{percent}%</span>
        <span className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden>
          <span className="block h-full bg-(color:--accent)" style={{ width: `${percent}%` }} />
        </span>
      </span>
    </Link>
  )
}

function VocabRow() {
  // Counts come from the words themselves (the four small words chunks, precached by the PWA).
  const [themes, setThemes] = useState(loadedThemes)
  useEffect(() => {
    if (themes) return
    let live = true
    void loadAllThemes()
      .then((t) => live && setThemes(t))
      .catch(() => undefined) // offline, never downloaded: no counts
    return () => {
      live = false
    }
  }, [themes])
  const words = themes?.reduce((n, t) => n + t.words.length, 0)
  const langs = useAllowedLangs()
  return (
    <Link to="/learning/vocabolario" className={rowCls}>
      <span className="w-7 text-center text-xl" aria-hidden>
        🗂️
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">Vocabolario</span>
        <span className="block truncate text-sm text-slate-500 dark:text-slate-400">
          {langs.join(' · ')} · {visibleThemes(themes).length} temi{words === undefined ? '' : ` · ${words} parole`}
        </span>
      </span>
      <span aria-hidden className="text-slate-400">
        ›
      </span>
    </Link>
  )
}

// Extra rows at the end of a group (not courses); `id` is what a guest must be granted to see it.
const groupExtras: Partial<Record<CourseGroupId, { node: ReactNode; id: string }>> = {
  lingue: { node: <VocabRow />, id: VOCAB_COURSE_ID },
}

/** The group's extra row, if this viewer may see it. */
function visibleExtra(groupId: CourseGroupId, vocab: boolean) {
  const extra = groupExtras[groupId]
  return extra && (extra.id !== VOCAB_COURSE_ID || vocab) ? extra : undefined
}

/** Every course this viewer sees, by area (areas with nothing visible are left out). */
export function CourseList() {
  const { access, metas: visible, vocab } = useVisibleCourses()
  if (!access) return null
  return courseGroups.map((g) => {
    const metas = visible.filter((m) => m.group === g.id)
    const extra = visibleExtra(g.id, vocab)
    if (metas.length === 0 && !extra) return null
    return (
      <section key={g.id} aria-labelledby={`learning-${g.id}`}>
        <h2
          id={`learning-${g.id}`}
          className="mb-2 px-1 text-sm font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300"
        >
          {g.title}
        </h2>
        <Card className="divide-y divide-slate-200 overflow-hidden p-0! dark:divide-slate-800">
          {metas.map((m) => (
            <CourseRow key={m.id} meta={m} />
          ))}
          {extra?.node}
        </Card>
      </section>
    )
  })
}

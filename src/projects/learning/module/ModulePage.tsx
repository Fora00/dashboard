import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FOCUS_RING_INSET } from '../../../components/focus'
import { setPosition } from '../../../lib/learningSync'
import { lessonPlace } from '../../../lib/lessonPlace'
import { useBack, useListParams } from '../../../lib/listState'
import { CourseLoading } from '../ui/CourseLoading'
import { CardsTab } from './CardsTab'
import { goToHeading } from './headings'
import { LessonTab } from './LessonTab'
import { NotDownloaded } from '../ui/NotDownloaded'
import { NotFound } from '../ui/NotFound'
import { PracticeTab } from './PracticeTab'
import { ProgressBars } from '../ui/ProgressBar'
import { courseHasChecklist, EMPTY_STATE, moduleProgress } from '../engine/progress'
import { QuizTab } from './QuizTab'
import { useCourseState } from '../engine/store'
import type { Course, CourseModule } from '../engine/types'
import { useCourse } from '../engine/useCourse'
import { BackLink } from '../../../components/PageHeader'
import { SegmentedTabs } from '../../../components/SegmentedTabs'

type TabId = 'lesson' | 'quiz' | 'cards' | 'practice'

/** Tab name with its count where there is room (the four must fit on a phone without scrolling). */
const counted = (name: string, n: number) => (
  <>
    {name}
    <span className="hidden sm:inline"> ({n})</span>
  </>
)

function tabsFor(m: CourseModule): { id: TabId; label: ReactNode }[] {
  return [
    { id: 'lesson' as const, label: 'Lezione' },
    ...(m.quiz.length ? [{ id: 'quiz' as const, label: counted('Quiz', m.quiz.length) }] : []),
    { id: 'cards' as const, label: counted('Carte', m.cards.length) },
    { id: 'practice' as const, label: counted('Pratica', m.practice.length) },
  ]
}

/** Previous / next module in course order, shown under every tab. */
function ModuleNav({ course, mod }: { course: Course; mod: CourseModule }) {
  const i = course.modules.findIndex((m) => m.id === mod.id)
  const prev = course.modules[i - 1]
  const next = course.modules[i + 1]
  const cls = `flex min-h-12 flex-1 flex-col justify-center rounded-xl border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800 ${FOCUS_RING_INSET}`
  return (
    <nav
      aria-label="Moduli"
      className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row dark:border-slate-800"
    >
      {prev && (
        <Link to={`/learning/${course.id}/${prev.id}`} className={cls}>
          <span className="text-xs text-slate-500 dark:text-slate-400">← Modulo precedente</span>
          <span className="font-medium">{prev.title}</span>
        </Link>
      )}
      {next ? (
        <Link to={`/learning/${course.id}/${next.id}`} className={`${cls} sm:text-right`}>
          <span className="text-xs text-slate-500 dark:text-slate-400">Modulo successivo →</span>
          <span className="font-medium">{next.title}</span>
        </Link>
      ) : (
        <Link to={`/learning/${course.id}`} className={`${cls} sm:text-right`}>
          <span className="text-xs text-slate-500 dark:text-slate-400">Ultimo modulo</span>
          <span className="font-medium">Torna al corso</span>
        </Link>
      )}
    </nav>
  )
}

/** Px below the sticky phone header (2 on wide screens: the accent line), so the tabs can stick under it. */
function useStickyTop(): number {
  const [top, setTop] = useState(0)
  useLayoutEffect(() => {
    const measure = () => {
      const h = document.querySelector('header')
      const r = h?.getBoundingClientRect()
      // No phone header (wide screens): stay under the 2px accent line.
      setTop(r && r.height > 0 && getComputedStyle(h!).position === 'sticky' ? Math.round(r.height) : 2)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  return top
}

function ModuleView({ course, mod }: { course: Course; mod: CourseModule }) {
  // The tab lives in the URL, so reopening the app (lastRoute.ts) comes back to it.
  const [params, setParams] = useListParams()
  const wanted = params.get('tab')
  const tab: TabId = tabsFor(mod).find((t) => t.id === wanted)?.id ?? 'lesson'
  const bar = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const shown = useRef<TabId | null>(null)
  // The window scrolls, not a container. A lesson opens at the section a search hit points to (?sec=n), else at the
  // heading reached last time; everything else opens at the top, and another tab at the start of its panel.
  useLayoutEffect(() => {
    const first = shown.current === null
    if (shown.current === tab) return
    shown.current = tab
    if (first) {
      const at = tab === 'lesson' ? (params.get('sec') ?? lessonPlace(course.id, mod.id)) : undefined
      if (at === undefined || !goToHeading(at)) window.scrollTo(0, 0)
      return
    }
    const hidden = bar.current!.getBoundingClientRect().bottom + 12 - panel.current!.getBoundingClientRect().top
    if (hidden > 0) window.scrollBy(0, -hidden)
  }, [course.id, mod.id, tab, params])
  // Remember where I am, so any device can offer "Riprendi da…".
  useEffect(() => {
    void setPosition(course.id, mod.id, tab)
  }, [course.id, mod.id, tab])
  const back = useBack({ to: `/learning/${course.id}`, label: course.title })
  const loaded = useCourseState(course.id)
  const read = loaded?.read.has(mod.id)
  const state = loaded ?? EMPTY_STATE
  const p = moduleProgress(course.id, mod, state)
  const tabs = tabsFor(mod)
  const stickyTop = useStickyTop()
  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink to={back.to} onClick={back.onClick}>
          {back.label}
        </BackLink>
        <h1 className="text-2xl font-semibold tracking-tight">{mod.title}</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {mod.subtitle}
          {read && <span className="font-medium text-emerald-700 dark:text-emerald-300"> · Lezione letta ✓</span>}
        </p>
        <div className="mt-3">
          <ProgressBars
            split={courseHasChecklist(course)}
            overall={p}
            know={p.know}
            skill={p.skill}
            label={`${mod.title}: progresso`}
          />
        </div>
      </div>

      {mod.verify && (
        <p
          role="note"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <strong>⚠ Da verificare.</strong> {mod.verify}
        </p>
      )}

      {/* Sticky: long lessons keep the tabs at hand (under the phone header, at the top on wide screens). */}
      <div
        ref={bar}
        className="sticky z-[5] -mx-1 bg-slate-50/95 px-1 py-1 backdrop-blur dark:bg-slate-900/95"
        style={{ top: stickyTop }}
      >
        <SegmentedTabs
          label="Sezioni del modulo"
          className="flex gap-1 rounded-xl bg-slate-100 p-1 *:px-1 dark:bg-slate-800"
          options={tabs}
          value={tab}
          onChange={(id) => setParams({ tab: id, sec: null })}
        />
      </div>

      <div ref={panel} role="tabpanel">
        {tab === 'lesson' && (
          <LessonTab
            courseId={course.id}
            mod={mod}
            read={read}
            // Reading on from a search hit: from now on the place is where you are, not the hit.
            onMove={() => params.has('sec') && setParams({ sec: null })}
          />
        )}
        {/* Mounted only once the saved state has loaded, so inputs start from it. */}
        {tab === 'quiz' && loaded && <QuizTab courseId={course.id} mod={mod} state={loaded} />}
        {tab === 'cards' && loaded && <CardsTab courseId={course.id} mod={mod} state={loaded} />}
        {tab === 'practice' && loaded && <PracticeTab courseId={course.id} mod={mod} state={loaded} />}
      </div>

      <ModuleNav course={course} mod={mod} />
    </div>
  )
}

export function ModulePage() {
  const { courseId, moduleId } = useParams()
  const { course, status } = useCourse(courseId)
  if (status === 'loading') return <CourseLoading />
  if (status === 'failed') return <NotDownloaded />
  const mod = course?.modules.find((m) => m.id === moduleId)
  if (!course || !mod) return <NotFound what="Modulo" />
  // key: switching module resets the tab and any per-module local state.
  return <ModuleView key={mod.id} course={course} mod={mod} />
}

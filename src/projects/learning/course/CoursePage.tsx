import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { FOCUS_RING_INSET } from '../../../components/focus'
import { MoreMenu } from '../../../components/MoreMenu'
import { CourseLoading } from '../ui/CourseLoading'
import { NotDownloaded } from '../ui/NotDownloaded'
import { NotFound } from '../ui/NotFound'
import { useCourse } from '../engine/useCourse'
import { ProgressBars } from '../ui/ProgressBar'
import { courseProgress, EMPTY_STATE, percent, type ModuleProgress } from '../engine/progress'
import { resetCourse } from '../../../lib/learningSync'
import { useCourseState, useResume } from '../engine/store'
import type { Course, CourseModule } from '../engine/types'
import { BackLink } from '../../../components/PageHeader'

/** Shown after picking "Azzera i progressi" in ⋯: asks once more. */
function ConfirmReset({ course, onClose }: { course: Course; onClose: () => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Button
        variant="danger"
        onClick={() => {
          // Ticks go with the progress; the photo diary stays (delete photos one by one).
          void resetCourse(course.id)
          onClose()
        }}
      >
        Conferma: azzera tutto
      </Button>
      <Button variant="ghost" onClick={onClose}>
        Annulla
      </Button>
    </div>
  )
}

/** Intro, notes and references: useful the first time, so closed. */
function AboutCourse({ course }: { course: Course }) {
  return (
    <details className="mt-3 rounded-xl border border-slate-200 dark:border-slate-800">
      <summary className={`flex min-h-10 cursor-pointer items-center px-3 text-sm font-medium ${FOCUS_RING_INSET}`}>
        Come funziona il corso
      </summary>
      <div className="flex flex-col gap-3 px-3 pb-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">{course.intro}</p>
        {course.notes?.map((n) => (
          <p key={n} className="text-xs text-slate-500 dark:text-slate-400">
            {n}
          </p>
        ))}
        {course.references?.map((r) => (
          <p key={r.path} className="text-xs break-words text-slate-500 dark:text-slate-400">
            <strong>{r.label}:</strong> <code>{r.path}</code>
            {r.note && <> — {r.note}</>}
          </p>
        ))}
      </div>
    </details>
  )
}

/** One module: title and percent (the subtitle only where there is room; it is on the module page anyway). */
function ModuleRow({
  courseId,
  mod,
  p,
  split,
  read,
}: {
  courseId: string
  mod: CourseModule
  p: ModuleProgress
  split: boolean
  read: boolean
}) {
  return (
    <li>
      <Link
        to={`/learning/${courseId}/${mod.id}`}
        className={`flex min-h-12 items-center gap-3 px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 ${FOCUS_RING_INSET}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{mod.title}</span>
          <span className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">{mod.subtitle}</span>
          {split && (
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              Sapere {p.know.percent}% · Saper fare {p.skill.total === 0 ? '—' : `${p.skill.percent}%`}
            </span>
          )}
          {read && <span className="block text-xs text-slate-600 dark:text-slate-300">Letta ✓</span>}
          {mod.verify && (
            <span className="block text-xs font-medium text-amber-700 dark:text-amber-300">⚠ da verificare</span>
          )}
        </span>
        {!split && (
          <span
            className={`shrink-0 text-sm tabular-nums ${p.percent === 100 ? 'font-medium text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {p.percent === 100 ? '✓' : `${p.percent}%`}
          </span>
        )}
      </Link>
    </li>
  )
}

function CourseView({ course }: { course: Course }) {
  const state = useCourseState(course.id) ?? EMPTY_STATE
  const progress = courseProgress(course, state)
  const resume = useResume(course.id)
  const resumeModule = resume && course.modules.find((m) => m.id === resume.moduleId)
  const [resetting, setResetting] = useState(false)
  // Levels whose state the user flipped from the default (only the level you are at is open).
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set())
  const groupOf = (m: CourseModule) => m.group ?? course.groups[0]?.id
  const levels = course.groups
    .map((g) => {
      const mods = course.modules.filter((m) => groupOf(m) === g.id)
      const sum = (f: (p: ModuleProgress) => number) => mods.reduce((n, m) => n + f(progress.modules[m.id]!), 0)
      return {
        ...g,
        mods,
        read: mods.filter((m) => state.read.has(m.id)).length,
        percent: percent(
          sum((p) => p.done),
          sum((p) => p.total),
        ),
      }
    })
    .filter((g) => g.mods.length > 0)
  const current = resumeModule ? groupOf(resumeModule) : (levels.find((g) => g.percent < 100) ?? levels[0])?.id
  const toggle = (id: string) =>
    setFlipped((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink to="/learning">Learning</BackLink>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            <span className="mr-2">{course.emoji}</span>
            {course.title}
          </h1>
          <MoreMenu items={[{ label: 'Azzera i progressi', onSelect: () => setResetting(true) }]} />
        </div>
        {resetting && <ConfirmReset course={course} onClose={() => setResetting(false)} />}
        <div className="mt-3">
          <ProgressBars
            split={progress.split}
            overall={progress}
            know={progress.know}
            skill={progress.skill}
            label="Progresso complessivo"
            counts
          />
        </div>
        {resume && resumeModule && (
          <Link
            to={`/learning/${course.id}/${resume.moduleId}?tab=${resume.tab}`}
            className="mt-3 flex min-h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
          >
            ▶ Riprendi da: {resumeModule.title}
          </Link>
        )}
        {progress.split && (
          <Link
            to={`/learning/${course.id}/diario`}
            className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            📷 Diario dei fogli
          </Link>
        )}
        <AboutCourse course={course} />
      </div>

      {levels.map((g) => {
        const open = (g.id === current) !== flipped.has(g.id)
        return (
          <Card key={g.id} className="overflow-hidden p-0!">
            <h2>
              <button
                type="button"
                onClick={() => toggle(g.id)}
                aria-expanded={open}
                className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm font-semibold ${FOCUS_RING_INSET}`}
              >
                <span className="min-w-0">{g.label}</span>
                <span className="shrink-0 text-xs font-normal text-slate-500 tabular-nums dark:text-slate-400">
                  {g.mods.length === 1 ? '1 modulo' : `${g.mods.length} moduli`}
                  {g.read > 0 && ` · ${g.read === 1 ? '1 letta' : `${g.read} lette`}`} · {g.percent}%{' '}
                  <span aria-hidden>{open ? '▾' : '▸'}</span>
                </span>
              </button>
            </h2>
            {open && (
              <ul className="divide-y divide-slate-100 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {g.mods.map((m) => (
                  <ModuleRow
                    key={m.id}
                    courseId={course.id}
                    mod={m}
                    p={progress.modules[m.id]!}
                    split={progress.split}
                    read={state.read.has(m.id)}
                  />
                ))}
              </ul>
            )}
          </Card>
        )
      })}
    </div>
  )
}

export function CoursePage() {
  const { courseId } = useParams()
  const { course, status } = useCourse(courseId)
  if (status === 'loading') return <CourseLoading />
  if (status === 'failed') return <NotDownloaded />
  return course ? <CourseView course={course} /> : <NotFound what="Corso" />
}

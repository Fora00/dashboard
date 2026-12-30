import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FOCUS_RING } from '../../../components/focus'
import { projects } from '../../../lib/projects'

/** One line about another project (its number that matters now): a tap opens that project (UR1). */
export function LinkRow({ project, title, summary }: { project: string; title: string; summary: ReactNode }) {
  const to = projects.find((p) => p.id === project)?.path
  if (!to) return null
  return (
    <Link
      to={to}
      className={`mb-3 flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm hover:border-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-600 ${FOCUS_RING}`}
    >
      <span className="shrink-0 font-medium text-slate-700 dark:text-slate-200">{title}</span>
      <span className="min-w-0 flex-1 truncate text-right text-xs text-slate-500 dark:text-slate-400">{summary}</span>
      <span aria-hidden="true" className="shrink-0 text-slate-400">
        →
      </span>
    </Link>
  )
}

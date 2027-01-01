import { useState, type ReactNode } from 'react'
import { FOCUS_RING_INSET } from './focus'

/** The card the closed rows sit in: Card's look without its padding, divided by lines. */
export const FOLD_CARD =
  'divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white text-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/50'

/** A closed row: title and a short summary; a tap opens the detail below. The content mounts only while open. */
export function Fold({ title, summary, children }: { title: string; summary?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <section>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left ${FOCUS_RING_INSET}`}
        >
          <span className="min-w-0 flex-1 font-medium text-slate-800 dark:text-slate-200">{title}</span>
          {summary && <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{summary}</span>}
          <span aria-hidden="true" className="shrink-0 text-slate-500 dark:text-slate-400">
            {open ? '▾' : '▸'}
          </span>
        </button>
      </h2>
      {open && <div className="px-4 pb-4">{children}</div>}
    </section>
  )
}

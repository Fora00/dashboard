import { useState, type ReactNode } from 'react'
import { FOCUS_RING, FOCUS_RING_INSET } from '../../components/focus'

// Small parts shared by the month view (MoneyMonth.tsx) and the year view (MoneyYear.tsx).

export type MonthTab = 'spese' | 'entrate' | 'andamento'

export function NavButton(props: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className={`min-h-11 min-w-11 rounded-lg text-2xl text-slate-700 hover:bg-slate-100 disabled:text-slate-300 disabled:hover:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 dark:disabled:text-slate-600 ${FOCUS_RING}`}
    >
      {props.children}
    </button>
  )
}

export function Tile(props: {
  label: string
  value: string
  sub: ReactNode
  tone?: 'good' | 'bad'
  extra?: ReactNode
}) {
  const tone =
    props.tone === 'bad'
      ? 'text-red-600 dark:text-red-400'
      : props.tone === 'good'
        ? 'text-emerald-700 dark:text-emerald-400'
        : ''
  return (
    <div className="min-w-0 rounded-xl bg-slate-100 p-2.5 dark:bg-slate-800">
      <div className="text-xs text-slate-600 dark:text-slate-300">{props.label}</div>
      <div className={`truncate text-lg font-semibold tabular-nums sm:text-xl ${tone}`}>{props.value}</div>
      {props.sub ? (
        <div className="text-[11px] leading-tight text-slate-600 dark:text-slate-300">{props.sub}</div>
      ) : null}
      {props.extra}
    </div>
  )
}

/**
 * A closed row of the month view's "second order" card (UR1): title and the one number that matters; a tap opens the
 * detail below. The rows sit in one Card, divided by lines.
 */
export function FoldRow(props: {
  title: string
  summary: ReactNode
  tone?: 'good' | 'bad' | 'warn' | undefined
  testId?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const tone =
    props.tone === 'bad'
      ? 'text-red-600 dark:text-red-400'
      : props.tone === 'warn'
        ? 'text-amber-700 dark:text-amber-300'
        : props.tone === 'good'
          ? 'text-emerald-700 dark:text-emerald-400'
          : 'text-slate-600 dark:text-slate-300'
  return (
    <section data-testid={props.testId}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm ${FOCUS_RING_INSET}`}
        >
          <span className="shrink-0 font-semibold">{props.title}</span>
          <span className={`min-w-0 flex-1 truncate text-right tabular-nums ${tone}`}>{props.summary}</span>
          <span aria-hidden className="shrink-0 text-slate-500 dark:text-slate-400">
            {open ? '▾' : '▸'}
          </span>
        </button>
      </h2>
      {open && <div className="px-4 pb-4">{props.children}</div>}
    </section>
  )
}

import type { ReactNode } from 'react'
import { FOCUS_RING } from '../../components/focus'
import { MUTED } from '../../components/text'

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
      <div className={MUTED}>{props.label}</div>
      <div className={`truncate text-lg font-semibold tabular-nums sm:text-xl ${tone}`}>{props.value}</div>
      {props.sub ? (
        <div className="text-[11px] leading-tight text-slate-500 dark:text-slate-400">{props.sub}</div>
      ) : null}
      {props.extra}
    </div>
  )
}

import { CategoryName } from './CategoryName'
import type { ReactNode } from 'react'
import { euro } from './moneyStats'
import { MUTED } from '../../components/text'
import type { Slice } from './moneyStyle'

// The donut and its list, side by side in the Spese and Entrate tabs.

export function Donut({
  slices,
  total,
  title,
  active,
  onHover,
  onPick,
}: {
  slices: readonly Slice[]
  total: number
  title: string
  active: number | null
  onHover: (i: number | null) => void
  onPick: (i: number) => void
}) {
  const R = 90
  const r = 58
  const c = 100
  const pt = (rad: number, a: number) => `${c + rad * Math.cos(a)} ${c + rad * Math.sin(a)}`
  const fracs = slices.map((s) => (total > 0 ? s.node.value / total : 0))
  const starts = fracs.map((_, i) => -Math.PI / 2 + fracs.slice(0, i).reduce((a, f) => a + f, 0) * Math.PI * 2)
  return (
    <svg
      viewBox="0 0 200 200"
      className="size-36 shrink-0 sm:size-48"
      role="img"
      aria-label={`${title}: ${euro(total)}`}
    >
      {slices.map((s, i) => {
        const frac = fracs[i]!
        const start = starts[i]!
        const a1 = start + frac * Math.PI * 2
        if (frac <= 0) return null
        const d =
          frac >= 0.9999
            ? `M${c} ${c - R}A${R} ${R} 0 1 1 ${c - 0.01} ${c - R}L${c - 0.01} ${c - r}A${r} ${r} 0 1 0 ${c} ${c - r}Z`
            : `M${pt(R, start)}A${R} ${R} 0 ${a1 - start > Math.PI ? 1 : 0} 1 ${pt(R, a1)}L${pt(r, a1)}A${r} ${r} 0 ${a1 - start > Math.PI ? 1 : 0} 0 ${pt(r, start)}Z`
        return (
          <path
            key={s.node.id}
            d={d}
            fill={s.color}
            className="cursor-pointer stroke-white transition-opacity dark:stroke-slate-900"
            strokeWidth={2}
            opacity={active === null || active === i ? 1 : 0.35}
            onMouseEnter={() => onHover(i)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onPick(i)}
          >
            <title>{`${s.node.label}: ${euro(s.node.value)} (${Math.round(frac * 100)}%)`}</title>
          </path>
        )
      })}
      {/* On phones the name is just above the donut already, and too small to read in here. */}
      <text x="100" y="88" textAnchor="middle" className="fill-slate-500 text-[12px] max-sm:hidden dark:fill-slate-400">
        {title.length > 18 ? `${title.slice(0, 17)}…` : title}
      </text>
      <text
        x="100"
        y="108"
        textAnchor="middle"
        className="fill-slate-900 text-[19px] font-semibold dark:fill-slate-100"
      >
        {euro(total)}
      </text>
    </svg>
  )
}

export function SliceList({
  slices,
  total,
  active,
  onHover,
  row,
  left,
  shareOf = 'del totale',
}: {
  slices: readonly Slice[]
  total: number
  active: number | null
  onHover: (i: number | null) => void
  row: (s: Slice, i: number, body: ReactNode) => ReactNode
  /** One month: say what is left of each category's budget, with this word. A year's budget may cover only some
   *  months, so there the budget itself is shown. */
  left?: 'restano' | 'avanzati' | undefined
  /** What the percentages are a share of: below the first level it is the group, not everything. */
  shareOf?: string | undefined
}) {
  return (
    <ul className="w-full min-w-0 space-y-0.5">
      {slices.map((s, i) => {
        const pct = total > 0 ? Math.round((s.node.value / total) * 100) : 0
        const b = s.node.budget
        const body = (
          <>
            <span className="size-3 shrink-0 rounded" style={{ background: s.color }} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">
                <CategoryName name={s.node.label} />
                {s.node.id === '__altro__' && <span className={MUTED}> ({s.node.children.length})</span>}
              </span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: s.color }} />
              </span>
              <span className={`mt-0.5 block tabular-nums ${MUTED}`}>
                {pct}% {shareOf}
                {/* A group's overrun is the sum of its categories': beside the group's budget it would not add up. */}
                {s.node.children.length === 0 &&
                  b !== null &&
                  b > 0 &&
                  (left ? s.node.over <= 0 && ` · ${left} ${euro(b - s.node.value)}` : ` · budget ${euro(b)}`)}
                {s.node.over > 0 && (
                  <span className="text-red-600 dark:text-red-400"> · {euro(s.node.over)} oltre budget</span>
                )}
              </span>
            </span>
            <span className="shrink-0 self-start text-right text-sm tabular-nums">{euro(s.node.value)}</span>
          </>
        )
        return (
          <li
            key={s.node.id}
            onMouseEnter={() => onHover(i)}
            onMouseLeave={() => onHover(null)}
            className={`rounded-lg ${active === i ? 'bg-slate-100 dark:bg-slate-800' : ''}`}
          >
            {row(s, i, body)}
          </li>
        )
      })}
    </ul>
  )
}

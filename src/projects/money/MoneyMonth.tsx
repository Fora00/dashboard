import { CategoryName } from './CategoryName'
import { useId, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { MoneyBalance } from '../../lib/db'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { monthSummary } from './balancesStats'
import type { BudgetedLine } from './moneyBudgets'
import { foldSmall, spendTree, UBER_LABEL, type Group, type SpendNode } from './moneyGroups'
import { MONTHS_IT, addMonths, currentMonth, monthLabel } from './moneyPeriod'
import { categoryRows, euro, keptOf, outOf, totalsOf, type CategoryRow } from './moneyStats'
import { MoneyMonthAdjust } from './MoneyAdjust'
import { ForecastCard } from './MoneyForecast'
import { MoneyTxList } from './MoneyTxList'
import { UnusualCard } from './MoneyUnusual'
import { scopeLabel, type TxScope } from './txView'
import { needWantBars } from './yearView'

// Soldi month view (12/12/2026), the page's default: one month at a time with
// ‹ › navigation, three tiles (entrate, uscite, messo da parte + patrimonio),
// "Quanto mi resta" against the effective budgets (moneyBudgets.ts), and tabs
// Spese (donut Need/Want → macro → category, from the groups the link brings,
// moneyGroups.ts), Entrate (donut per source) and Andamento (12 months
// Need/Want, then the period views that used to open the page, passed in as
// `trend`). Local-first: everything comes from the lines on the device.
// MO20: a category row (Spese at the category level, Entrate) opens that
// month's transactions for it inline (MoneyTxList.tsx, one open at a time);
// its history page (MO14) is the chart button at the row's end.
// MO21: the tabs' parts (SpendTab, IncomeTab, NeedWantChart, Tile, NavButton)
// are shared with the year view (MoneyYear.tsx), which passes a year scope.
// MO25: an open spend category row has a "Budget" button and the over-budget chips of
// Quanto mi resta are buttons: both open the MO8 sheet for the shown month (Money.tsx).
// MO28: "Spese insolite" for the shown month (MoneyUnusual.tsx), under Quanto mi resta.
// MO27: the month in progress shows "A fine mese" (MoneyForecast.tsx) under the tiles.
// Gestione recap (MoneyAdjust.tsx): the month's net and entries, and the year so far, under Spese insolite.

export type MonthTab = 'spese' | 'entrate' | 'andamento'

// Categorical slots (dataviz reference palette), light and dark steps; Need = slot 1, Want = slot 2.
export const PALETTE =
  '[--s1:#257de0] [--s2:#f47230] [--s3:#00b894] [--s4:#f2a600] [--s5:#ee7fac] [--s6:#008a17] [--s7:#6a4ce2] [--s8:#ec4647] [--sx:#94a3b8] ' +
  'dark:[--s1:#338ced] dark:[--s2:#e76624] dark:[--s3:#00a888] dark:[--s4:#d28e05] dark:[--s5:#e24d8b] dark:[--s6:#0aac23] dark:[--s7:#9887ef] dark:[--s8:#eb6263] dark:[--sx:#64748b]'
const SLOTS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)']
const UBER_COLOR: Record<string, string> = {
  need: 'var(--s1)',
  want: 'var(--s2)',
  none: 'var(--sx)',
}
export const MUTED = 'text-xs text-slate-500 dark:text-slate-400'

interface Props {
  lines: readonly BudgetedLine[]
  groups: ReadonlyMap<string, Group>
  balances: readonly MoneyBalance[]
  months: readonly string[]
  month: string
  setMonth: (m: string) => void
  tab: MonthTab
  setTab: (t: MonthTab) => void
  /** The Andamento tab's lower part: the period views (filters, comparison, tables). */
  trend: ReactNode
  /** The Mese | Anno switch, beside the navigation (MO21). */
  switcher?: ReactNode
  /** MO25: open the budget sheet of a category for the shown month. */
  onBudget?: ((category: string) => void) | undefined
}

export function MoneyMonth(props: Props) {
  const { lines, groups, balances, months, month, setMonth, tab, setTab } = props
  const i = months.indexOf(month)
  const monthLines = useMemo(() => lines.filter((l) => l.month === month), [lines, month])
  const t = useMemo(() => totalsOf(monthLines), [monthLines])
  const rows = useMemo(
    () => ({
      spend: categoryRows(monthLines, 'spend', null),
      oneoff: categoryRows(monthLines, 'oneoff', null),
      income: categoryRows(monthLines, 'income', null),
    }),
    [monthLines],
  )
  const prevT = useMemo(() => {
    const p = addMonths(month, -1)
    const ls = lines.filter((l) => l.month === p)
    return ls.length ? totalsOf(ls) : null
  }, [lines, month])
  const ytdT = useMemo(() => {
    const from = `${month.slice(0, 4)}-01`
    return totalsOf(lines.filter((l) => l.month >= from && l.month <= month))
  }, [lines, month])
  const bal = useMemo(() => (balances.length ? monthSummary(balances, month) : null), [balances, month])
  const last12 = useMemo(() => Array.from({ length: 12 }, (_, k) => addMonths(month, k - 11)), [month])

  return (
    <div className={`mt-6 space-y-4 ${PALETTE}`} data-testid="money-month">
      <div className="flex items-center gap-2">
        {props.switcher}
        <nav
          aria-label="Mese mostrato"
          className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-800/50"
        >
          <NavButton label="Mese precedente" disabled={i <= 0} onClick={() => setMonth(months[i - 1]!)}>
            ‹
          </NavButton>
          <div className="text-center">
            <div className="text-base font-semibold" data-testid="money-month-label">
              {monthLabel(month)}
            </div>
            <div className={MUTED}>{month === currentMonth() ? 'mese in corso' : 'mese chiuso'}</div>
          </div>
          <NavButton label="Mese successivo" disabled={i >= months.length - 1} onClick={() => setMonth(months[i + 1]!)}>
            ›
          </NavButton>
        </nav>
      </div>

      <SegmentedTabs
        label="Vista del mese"
        kind="choice"
        options={[
          { id: 'spese', label: 'Spese' },
          { id: 'entrate', label: 'Entrate' },
          { id: 'andamento', label: 'Andamento' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'spese' && (
        <SpendTab
          key={month}
          rows={[...rows.spend, ...rows.oneoff]}
          groups={groups}
          scope={{ month }}
          onBudget={props.onBudget}
        />
      )}
      {tab === 'entrate' && <IncomeTab key={month} rows={rows.income} scope={{ month }} />}
      {tab === 'andamento' && (
        <>
          <Card>
            <NeedWantChart
              lines={lines}
              groups={groups}
              months={last12}
              title="Ultimi 12 mesi"
              testId="money-needwant"
            />
          </Card>
          {props.trend}
        </>
      )}

      <Tiles t={t} prev={prevT} prevMonth={addMonths(month, -1)} bal={bal} />
      {month === currentMonth() && <ForecastCard lines={lines} month={month} />}
      <LeftCard rows={[...rows.spend, ...rows.oneoff]} month={month} onBudget={props.onBudget} />
      <UnusualCard month={month} />
      <MoneyMonthAdjust month={month} t={t} ytd={ytdT} />
    </div>
  )
}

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

const signed = (c: number) => `${c >= 0 ? '+' : '−'}${euro(Math.abs(c))}`
const short = (m: string) => MONTHS_IT[Number(m.slice(5, 7)) - 1]!

function Tiles(props: {
  t: ReturnType<typeof totalsOf>
  prev: ReturnType<typeof totalsOf> | null
  prevMonth: string
  bal: ReturnType<typeof monthSummary> | null
}) {
  const { t, prev, prevMonth, bal } = props
  const out = outOf(t)
  const kept = keptOf(t)
  const pct = t.income > 0 ? Math.round((kept / t.income) * 100) : null
  const vs = (now: number, before: number | undefined) =>
    before === undefined ? null : `${signed(now - before)} vs ${short(prevMonth)}`
  const keptSub = [
    pct !== null ? `${pct}% delle entrate` : null,
    t.oneoff ? `senza una tantum ${euro(kept + t.oneoff)}` : null,
  ].filter(Boolean)
  return (
    <div className="grid grid-cols-3 gap-2" data-testid="money-month-tiles">
      <Tile label="Entrate" value={euro(t.income)} sub={vs(t.income, prev?.income)} />
      <Tile
        label="Uscite"
        value={euro(out)}
        sub={t.oneoff ? `di cui una tantum ${euro(t.oneoff)}` : vs(out, prev ? outOf(prev) : undefined)}
      />
      <Tile
        label="Messo da parte"
        value={euro(kept)}
        tone={kept < 0 ? 'bad' : 'good'}
        sub={keptSub.join(' · ') || null}
        extra={
          bal && bal.now.total !== 0 ? (
            <Link
              to="/soldi/patrimonio"
              className="mt-1 block text-[11px] text-slate-600 underline underline-offset-2 dark:text-slate-300"
            >
              Patrimonio {euro(bal.now.total)}
              {bal.prev ? ` (${signed(bal.now.total - bal.prev.total)})` : ''}
            </Link>
          ) : null
        }
      />
    </div>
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

/** "Quanto mi resta": the month's budgets (dashboard rules or GreenBooks, as applied) against what went out. */
function LeftCard({
  rows,
  month,
  onBudget,
}: {
  rows: readonly CategoryRow[]
  month: string
  onBudget?: ((category: string) => void) | undefined
}) {
  const [today] = useState(() => new Date().getDate())
  const budgeted = rows.filter((r) => r.budget !== null && r.budget > 0)
  if (budgeted.length === 0)
    return (
      <Card>
        <h2 className="text-sm font-semibold">Quanto mi resta</h2>
        <p className={`mt-1 ${MUTED}`}>Nessun budget per {monthLabel(month)}.</p>
      </Card>
    )
  const B = budgeted.reduce((a, r) => a + r.budget!, 0)
  const S = budgeted.reduce((a, r) => a + r.value, 0)
  const R = B - S
  const isCur = month === currentMonth()
  const dim = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
  const daysLeft = isCur ? dim - today + 1 : 0
  const over = budgeted.filter((r) => r.value > r.budget!).sort((a, b) => b.value - b.budget! - (a.value - a.budget!))
  const near = budgeted
    .filter((r) => r.value <= r.budget! && r.value >= r.budget! * 0.8)
    .sort((a, b) => b.value / b.budget! - a.value / a.budget!)
  return (
    <Card data-testid="money-left">
      <h2 className="text-sm font-semibold">{isCur ? 'Quanto mi resta' : 'Budget del mese'}</h2>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3">
        <div className={`text-2xl font-semibold tabular-nums ${R < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>
          {R >= 0 ? `${euro(R)} ${isCur ? 'rimasti' : 'avanzati'}` : `${euro(-R)} oltre`}
        </div>
        <div className={MUTED}>
          speso {euro(S)} di {euro(B)} nelle categorie con budget
        </div>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        role="meter"
        aria-label="Budget usato"
        aria-valuemin={0}
        aria-valuemax={B}
        aria-valuenow={Math.min(S, B)}
      >
        <div
          className={`h-full rounded-full ${R < 0 ? 'bg-red-500' : 'bg-(color:--accent)'}`}
          style={{ width: `${Math.min(100, (S / B) * 100)}%` }}
        />
      </div>
      <p className={`mt-1.5 ${MUTED}`}>
        {isCur
          ? `${daysLeft} ${daysLeft === 1 ? 'giorno' : 'giorni'} alla fine del mese${R > 0 && daysLeft > 0 ? ` · ${euro(R / daysLeft)} al giorno` : ''}`
          : `${budgeted.length} categorie con budget`}
      </p>
      {(over.length > 0 || near.length > 0) && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {over.slice(0, 4).map((r) =>
            onBudget ? (
              <button
                key={r.category}
                type="button"
                className="min-h-10 rounded-full bg-red-100 px-3 text-xs text-red-800 underline-offset-2 hover:underline dark:bg-red-900/40 dark:text-red-200"
                aria-label={`Budget ${r.category}: +${euro(r.value - r.budget!)} oltre`}
                onClick={() => onBudget(r.category)}
              >
                <CategoryName name={r.category} />: +{euro(r.value - r.budget!)}
              </button>
            ) : (
              <span
                key={r.category}
                className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800 dark:bg-red-900/40 dark:text-red-200"
              >
                <CategoryName name={r.category} />: +{euro(r.value - r.budget!)}
              </span>
            ),
          )}
          {near.slice(0, 3).map((r) => (
            <span key={r.category} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">
              <CategoryName name={r.category} />: {Math.round((r.value / r.budget!) * 100)}%
            </span>
          ))}
        </div>
      )}
    </Card>
  )
}

// --- Donut + list ------------------------------------------------------------------

interface Slice {
  node: SpendNode
  color: string
}

/** Colors follow the entity: uber colors are fixed; below, slots go by name order (never by size). */
function colorize(nodes: readonly SpendNode[], level: number): Slice[] {
  if (level === 0)
    return nodes.map((n) => ({
      node: n,
      color: UBER_COLOR[n.id] ?? 'var(--sx)',
    }))
  const named = nodes
    .filter((n) => n.id !== '__altro__')
    .map((n) => n.label)
    .sort((a, b) => a.localeCompare(b))
  return nodes.map((n) => ({
    node: n,
    color: n.id === '__altro__' ? 'var(--sx)' : SLOTS[named.indexOf(n.label) % SLOTS.length]!,
  }))
}

function Donut({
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
    <svg viewBox="0 0 200 200" className="h-48 w-48 shrink-0" role="img" aria-label={`${title}: ${euro(total)}`}>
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
      <text x="100" y="95" textAnchor="middle" className="fill-slate-500 text-[12px] dark:fill-slate-400">
        {title.length > 18 ? `${title.slice(0, 17)}…` : title}
      </text>
      <text
        x="100"
        y="118"
        textAnchor="middle"
        className="fill-slate-900 text-[19px] font-semibold dark:fill-slate-100"
      >
        {euro(total)}
      </text>
    </svg>
  )
}

function SliceList({
  slices,
  total,
  active,
  onHover,
  row,
}: {
  slices: readonly Slice[]
  total: number
  active: number | null
  onHover: (i: number | null) => void
  row: (s: Slice, i: number, body: ReactNode) => ReactNode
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
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <span className="block text-sm">{euro(s.node.value)}</span>
              <span className={`block ${MUTED}`}>
                {pct}%{b !== null && b > 0 ? ` · budget ${euro(b)}` : ''}
                {s.node.over > 0 && <span className="text-red-600 dark:text-red-400"> +{euro(s.node.over)}</span>}
              </span>
            </span>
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

const ROW = `flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left ${FOCUS_RING}`

/**
 * A category row (MO20): tapping it opens the month's transactions for it right below (aria-expanded, tap
 * again closes); the chart button at the end goes to the category's history page (MO14).
 */
function CategoryRow(props: {
  category: string
  scope: TxScope
  open: boolean
  onToggle: () => void
  onBudget?: ((category: string) => void) | undefined
  children: ReactNode
}) {
  const listId = useId()
  return (
    <>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-expanded={props.open}
          aria-controls={props.open ? listId : undefined}
          onClick={props.onToggle}
          className={`${ROW} min-w-0 flex-1`}
        >
          {props.children}
        </button>
        <Link
          to={`/soldi/categoria/${encodeURIComponent(props.category)}`}
          aria-label={`Storico ${props.category}`}
          title={`Storico ${props.category}`}
          className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${FOCUS_RING}`}
        >
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
            <path d="M3 3v14h14" strokeLinecap="round" />
            <path d="M6 13l3.5-4 3 2.5L17 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
      {props.open && props.onBudget && (
        <div className="mx-2 mb-1 flex justify-end">
          <button
            type="button"
            className="min-h-10 rounded-lg px-3 text-sm font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => props.onBudget!(props.category)}
          >
            Budget {props.category}
          </button>
        </div>
      )}
      {props.open && <MoneyTxList id={listId} scope={props.scope} category={props.category} />}
    </>
  )
}

export function SpendTab({
  rows,
  groups,
  scope,
  onBudget,
}: {
  rows: readonly CategoryRow[]
  groups: ReadonlyMap<string, Group>
  scope: TxScope
  /** MO25: the month view's Budget button in an open category row. */
  onBudget?: ((category: string) => void) | undefined
}) {
  const tree = useMemo(() => spendTree(rows, groups), [rows, groups])
  const [path, setPath] = useState<string[]>([])
  const [active, setActive] = useState<number | null>(null)
  const [openCat, setOpenCat] = useState<string | null>(null)
  // Tapping "Altro" unfolds the level: every item gets its own slice and row.
  const [showAll, setShowAll] = useState(false)
  // Walk the path; a level that no longer exists (other month) falls back to the top.
  let level: SpendNode[] = tree
  const names: string[] = []
  for (const id of path) {
    const next = level.find((n) => n.id === id)
    if (!next) break
    names.push(next.label)
    level = next.children
  }
  const depth = names.length
  if (tree.length === 0)
    return (
      <Card>
        <p className={MUTED}>Nessuna spesa in {scopeLabel(scope)}.</p>
      </Card>
    )
  const folded = foldSmall(level)
  const unfolded = showAll && folded.length < level.length
  const slices = colorize(unfolded ? level : folded, depth)
  const total = level.reduce((a, n) => a + n.value, 0)
  const title = depth === 0 ? 'Tutte le spese' : names[depth - 1]!
  const go = (n: SpendNode) => {
    setActive(null)
    if (n.id === '__altro__') return setShowAll(true)
    if (depth >= 2) return
    setOpenCat(null)
    setShowAll(false)
    setPath([...path.slice(0, depth), n.id])
  }
  return (
    <Card data-testid="money-spend">
      <div className="mb-2 flex flex-wrap items-center gap-1 text-sm">
        {['Tutte', ...names].map((n, i) =>
          i === depth ? (
            <b key={i} className="px-1">
              {n}
            </b>
          ) : (
            <span key={i} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setOpenCat(null)
                  setShowAll(false)
                  setPath(path.slice(0, i))
                }}
                className={`min-h-9 rounded-full bg-slate-100 px-3 dark:bg-slate-800 ${FOCUS_RING}`}
              >
                {n}
              </button>
              <span className="text-slate-400" aria-hidden>
                ›
              </span>
            </span>
          ),
        )}
      </div>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <Donut
          slices={slices}
          total={total}
          title={title}
          active={active}
          onHover={setActive}
          onPick={(i) => go(slices[i]!.node)}
        />
        <SliceList
          slices={slices}
          total={total}
          active={active}
          onHover={setActive}
          row={(s, _i, body) =>
            s.node.id === '__altro__' ? (
              <button
                type="button"
                onClick={() => go(s.node)}
                className={ROW}
                aria-label={`Altro: mostra tutte le ${s.node.children.length} voci`}
              >
                {body}
              </button>
            ) : depth >= 2 ? (
              <CategoryRow
                category={s.node.id}
                scope={scope}
                open={openCat === s.node.id}
                onToggle={() => setOpenCat(openCat === s.node.id ? null : s.node.id)}
                onBudget={onBudget}
              >
                {body}
              </CategoryRow>
            ) : (
              <button type="button" onClick={() => go(s.node)} className={ROW}>
                {body}
              </button>
            )
          }
        />
      </div>
      {unfolded && (
        <button
          type="button"
          onClick={() => {
            setActive(null)
            setShowAll(false)
          }}
          className={`mt-2 min-h-10 rounded-full bg-slate-100 px-4 text-sm dark:bg-slate-800 ${FOCUS_RING}`}
        >
          Meno: raggruppa le più piccole in Altro
        </button>
      )}
      {depth === 0 && tree.some((n) => n.id === 'none') && (
        <p className={`mt-2 ${MUTED}`}>
          «Fuori da Need/Want»: uscite di macro senza uber (es. Investimenti) e categorie senza macro («Da assegnare»).
          La mappa è in ~/life (money/data/category-macros.tsv); arriva con il prossimo link.
        </p>
      )}
      <p className={`mt-2 ${MUTED}`}>
        {depth < 2
          ? 'Tocca una fetta o una riga per scendere di livello.'
          : `Tocca una categoria per le sue transazioni ${'month' in scope ? 'del mese' : "dell'anno"}; il grafico in fondo alla riga apre il suo storico.`}
      </p>
    </Card>
  )
}

export function IncomeTab({ rows, scope }: { rows: readonly CategoryRow[]; scope: TxScope }) {
  const [active, setActive] = useState<number | null>(null)
  const [openCat, setOpenCat] = useState<string | null>(null)
  const nodes: SpendNode[] = rows
    .filter((r) => r.value > 0)
    .map((r) => ({
      id: r.category,
      label: r.category,
      value: r.value,
      budget: null,
      over: 0,
      children: [],
    }))
  if (nodes.length === 0)
    return (
      <Card>
        <p className={MUTED}>Nessuna entrata in {scopeLabel(scope)}.</p>
      </Card>
    )
  const slices = colorize(foldSmall(nodes), 1)
  const total = nodes.reduce((a, n) => a + n.value, 0)
  return (
    <Card data-testid="money-income">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <Donut slices={slices} total={total} title="Entrate" active={active} onHover={setActive} onPick={() => {}} />
        <SliceList
          slices={slices}
          total={total}
          active={active}
          onHover={setActive}
          row={(s, _i, body) =>
            s.node.id === '__altro__' ? (
              <div className={ROW}>{body}</div>
            ) : (
              <CategoryRow
                category={s.node.id}
                scope={scope}
                open={openCat === s.node.id}
                onToggle={() => setOpenCat(openCat === s.node.id ? null : s.node.id)}
              >
                {body}
              </CategoryRow>
            )
          }
        />
      </div>
      <p className={`mt-2 ${MUTED}`}>
        Tocca una categoria per le sue transazioni {'month' in scope ? 'del mese' : "dell'anno"}; il grafico in fondo
        alla riga apre il suo storico.
      </p>
      <p className={`mt-2 ${MUTED}`}>
        Una categoria che {'month' in scope ? 'nel mese' : "nell'anno"} incassa più di quanto spende (es. Dudexpress)
        conta qui; {'month' in scope ? 'nei mesi' : 'negli anni'} in cui spende, è tra le spese.
      </p>
    </Card>
  )
}

// --- Andamento: 12 months Need / Want ---------------------------------------------------

export function NeedWantChart({
  lines,
  groups,
  months,
  title,
  testId,
  onPick,
  canPick,
}: {
  lines: readonly BudgetedLine[]
  groups: ReadonlyMap<string, Group>
  months: readonly string[]
  title: string
  testId: string
  /** MO21: tapping a bar (a month with data, see canPick) opens that month. */
  onPick?: (month: string) => void
  canPick?: (month: string) => boolean
}) {
  const [withOneoff, setWithOneoff] = useState(false)
  const data = useMemo(
    () => needWantBars(lines, groups, months, withOneoff).map((b) => ({ ...b, m: b.month, inc: b.income })),
    [lines, groups, months, withOneoff],
  )
  const W = 700
  const H = 240
  const L = 44
  const B = 24
  const T = 8
  const max = Math.max(1, ...data.map((d) => Math.max(d.need + d.want + d.none + d.one, d.inc)))
  const mag = Math.pow(10, Math.floor(Math.log10(max)))
  const step = max / mag > 5 ? 2 * mag : max / mag > 2 ? mag : mag / 2
  const top = Math.ceil(max / step) * step
  const y = (v: number) => T + (H - T - B) * (1 - v / top)
  const bw = (W - L) / data.length
  const barW = Math.min(30, bw * 0.6)
  const ticks: number[] = []
  for (let v = 0; v <= top + 1; v += step) ticks.push(v)
  const KEYS = [
    ['need', 'var(--s1)', UBER_LABEL.need],
    ['want', 'var(--s2)', UBER_LABEL.want],
    ['none', 'var(--sx)', 'Fuori da Need/Want'],
    ['one', 'url(#money-hatch)', 'Una tantum'],
  ] as const
  return (
    <div data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <label className="flex min-h-10 items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            className="size-5"
            checked={withOneoff}
            onChange={(e) => setWithOneoff(e.target.checked)}
          />
          Includi le una tantum
        </label>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-1 block h-auto w-full"
        role={onPick ? 'group' : 'img'}
        aria-label={`Uscite Need e Want ed entrate, ${title.toLowerCase()}`}
      >
        <defs>
          <pattern id="money-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--sx)" strokeWidth="3" />
          </pattern>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W} y1={y(v)} y2={y(v)} className="stroke-slate-200 dark:stroke-slate-700" />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" className="fill-slate-500 text-[11px]">
              {v / 100 >= 1000 ? `${v / 100000}k` : Math.round(v / 100)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = L + i * bw + (bw - barW) / 2
          let base = 0
          return (
            <g key={d.m}>
              {KEYS.map(([k, fill, name]) => {
                const v = d[k]
                if (v <= 0) return null
                const y1 = y(base + v)
                const h = y(base) - y1
                base += v
                return (
                  <rect key={k} x={x} y={y1 + 1} width={barW} height={Math.max(0, h - 2)} fill={fill} rx={1}>
                    <title>{`${monthLabel(d.m)} · ${name}: ${euro(v)}`}</title>
                  </rect>
                )
              })}
              <line
                x1={x - 4}
                x2={x + barW + 4}
                y1={y(d.inc)}
                y2={y(d.inc)}
                strokeWidth={2}
                className="stroke-slate-900 dark:stroke-slate-100"
              >
                <title>{`${monthLabel(d.m)} · entrate: ${euro(d.inc)}`}</title>
              </line>
              <text x={x + barW / 2} y={H - 6} textAnchor="middle" className="fill-slate-500 text-[11px]">
                {short(d.m)}
              </text>
              {onPick && (canPick?.(d.m) ?? true) && (
                <rect
                  x={L + i * bw}
                  y={T}
                  width={bw}
                  height={H - T}
                  fill="transparent"
                  role="button"
                  tabIndex={0}
                  aria-label={`Apri ${monthLabel(d.m)}`}
                  className="cursor-pointer outline-none hover:fill-slate-500/10 focus-visible:fill-slate-500/15"
                  onClick={() => onPick(d.m)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return
                    e.preventDefault()
                    onPick(d.m)
                  }}
                >
                  <title>{`${monthLabel(d.m)}: Need ${euro(d.need)}, Want ${euro(d.want)}, entrate ${euro(d.inc)}`}</title>
                </rect>
              )}
            </g>
          )
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: 'var(--s1)' }} /> {UBER_LABEL.need}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: 'var(--s2)' }} /> {UBER_LABEL.want}
        </span>
        {data.some((d) => d.none > 0) && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: 'var(--sx)' }} /> Fuori da Need/Want
          </span>
        )}
        {withOneoff && (
          <span className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-sm border border-slate-400"
              style={{
                background: 'repeating-linear-gradient(45deg, var(--sx) 0 2px, transparent 2px 4px)',
              }}
            />{' '}
            Una tantum
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 bg-slate-900 dark:bg-slate-100" /> Entrate
        </span>
      </div>
      {onPick && (
        // MO31: on an iPhone a bar is ~27px wide; the chips are the 40px way to open a month.
        <nav aria-label="Apri un mese" className="mt-3 grid grid-cols-6 gap-1" data-testid={`${testId}-chips`}>
          {data.map((d) =>
            (canPick?.(d.m) ?? true) ? (
              <button
                key={d.m}
                type="button"
                className="min-h-10 rounded-lg bg-slate-100 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                aria-label={monthLabel(d.m)}
                onClick={() => onPick(d.m)}
              >
                {short(d.m)}
              </button>
            ) : (
              <span
                key={d.m}
                className="flex min-h-10 items-center justify-center text-sm text-slate-400 dark:text-slate-600"
              >
                {short(d.m)}
              </span>
            ),
          )}
        </nav>
      )}
      {onPick && <p className={`mt-2 ${MUTED}`}>Tocca una barra o un mese per aprirlo.</p>}
      <p className={`mt-2 ${MUTED}`}>Sotto: periodi, confronto con l'anno prima, tabelle e budget, come prima.</p>
    </div>
  )
}

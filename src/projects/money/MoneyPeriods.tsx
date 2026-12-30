import { CategoryName } from './CategoryName'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { MoneyBudget, MoneyBudgetChoice, MoneyGoal } from '../../lib/db'
import { Card } from '../../components/Card'
import { SectionTitle } from '../../components/SectionTitle'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { Button } from '../../components/Button'
import { MoneyBudgetSheet } from './MoneyBudgetSheet'
import { MoneyGoalSheet } from './MoneyGoalSheet'
import { goalFor } from './moneyGoals'
import { MoneyCategories } from './MoneyCategories'
import { MoneyAdjust } from './MoneyAdjust'
import { applyBudgets, type BudgetConflict, type BudgetedLine } from './moneyBudgets'
import { MoneyMonthChart, type ChartCompare } from './MoneyMonthChart'
import { MoneyTrends } from './MoneyTrendView'
import { ProjectionCard } from './ProjectionCard'
import { forecastBudget, forecastLabel, projectYear, projectionShown } from './moneyProjection'
import {
  availableMonths,
  currentMonth,
  defaultSelection,
  monthsIn,
  periodLabel,
  periodLines,
  resolveComparison,
  resolvePeriod,
  shortLabel,
  type Comparison,
  type Selection,
} from './moneyPeriod'
import { categoryRows, euro, monthlyTotals, scaleTotals, totalsOf, type CategoryRow, type Line } from './moneyStats'
import { Controls } from './MoneyPeriodControls'
import { Tiles } from './MoneyPeriodTiles'
import { Tables } from './MoneyPeriodTables'
import { YearVersus } from './MoneyYearVersus'
import { CopyBudgets } from './MoneyCopyBudgets'

// The period views (filters, comparison, Grafici / Tabella / Nel tempo): the body of Confronta periodi
// (MoneyCompare.tsx).

type View = 'charts' | 'table' | 'trend'

/** Window of the projection on Grafici (Andamento uses its own selector). */
const PROJECTION_WINDOW = 3

export function MoneyPeriods(props: {
  lines: Line[]
  rules: MoneyBudget[]
  choices: MoneyBudgetChoice[]
  goals: MoneyGoal[]
}) {
  const { lines: allLines, rules, choices, goals } = props
  const cur = currentMonth()
  const hasCurrent = allLines.some((l) => l.month === cur)
  const [excludeCurrent, setExclude] = useState(false)
  const raw = useMemo(
    () => (excludeCurrent && hasCurrent ? allLines.filter((l) => l.month !== cur) : allLines),
    [allLines, excludeCurrent, hasCurrent, cur],
  )
  // Effective budgets first, so every view and categoryRows work unchanged.
  const applied = useMemo(() => {
    const newest = raw.reduce((m, l) => (l.month > m ? l.month : m), '')
    return applyBudgets(raw, rules, choices, newest)
  }, [raw, rules, choices])
  const lines = applied.lines
  const months = useMemo(() => availableMonths(lines), [lines])
  const [picked, setPicked] = useState<Selection | null>(null)
  const [view, setView] = useState<View>('charts')

  if (months.length === 0) {
    return (
      <div className="mt-6 space-y-3">
        <ExcludeToggle show={hasCurrent} value={excludeCurrent} onChange={setExclude} />
        <p className="text-sm text-slate-500 dark:text-slate-400">Nessun mese chiuso da mostrare.</p>
      </div>
    )
  }
  const sel = picked ?? defaultSelection(months)
  const set = (patch: Partial<Selection>) => setPicked({ ...sel, ...patch })
  return (
    <MoneyView
      lines={lines}
      raw={raw}
      rules={rules}
      goals={goals}
      conflicts={applied.conflicts}
      months={months}
      sel={sel}
      set={set}
      view={view}
      setView={setView}
      toggle={<ExcludeToggle show={hasCurrent} value={excludeCurrent} onChange={setExclude} />}
    />
  )
}

function ExcludeToggle({ show, value, onChange }: { show: boolean; value: boolean; onChange: (v: boolean) => void }) {
  if (!show) return null
  return (
    <label className="flex min-h-10 items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
      <input type="checkbox" className="size-5 shrink-0" checked={value} onChange={(e) => onChange(e.target.checked)} />
      Escludi il mese in corso
    </label>
  )
}

function MoneyView(props: {
  lines: BudgetedLine[]
  raw: Line[]
  rules: MoneyBudget[]
  goals: MoneyGoal[]
  conflicts: Map<string, BudgetConflict[]>
  months: string[]
  sel: Selection
  set: (patch: Partial<Selection>) => void
  view: View
  setView: (v: View) => void
  toggle: ReactNode
}) {
  const { lines, raw, rules, goals, conflicts, months, sel, set, view, setView, toggle } = props
  const [editing, setEditing] = useState<string | null>(null)
  const [goalOpen, setGoalOpen] = useState<number | null>(null)
  const period = useMemo(() => resolvePeriod(sel, months), [sel, months])
  const cmp = useMemo(() => {
    const c = resolveComparison(sel, period, lines)
    // A comparison with no data at all says so once instead of showing zeros.
    return c && c.covered === 0 ? { empty: c } : { c }
  }, [sel, period, lines])
  const c: Comparison | null = cmp.c ?? null
  const current = useMemo(() => periodLines(lines, period), [lines, period])
  const t = useMemo(() => totalsOf(current), [current])
  const ct = useMemo(() => (c ? scaleTotals(totalsOf(c.lines), c.scale) : null), [c])
  const pMonths = useMemo(() => monthsIn(period), [period])
  const values = useMemo(() => monthlyTotals(lines, period), [lines, period])
  const chartCompare = useMemo<ChartCompare | null>(() => {
    if (!c) return null
    if (c.period === null) {
      return {
        label: c.label,
        flat: true,
        months: [],
        values: [scaleTotals(totalsOf(c.lines), 1 / c.covered)],
      }
    }
    return {
      label: c.label,
      flat: false,
      months: monthsIn(c.period),
      values: monthlyTotals(lines, c.period),
    }
  }, [c, lines])
  const rows = useMemo(() => {
    const cl = c ? { lines: c.lines, scale: c.scale } : null
    return {
      spend: categoryRows(current, 'spend', cl),
      oneoff: categoryRows(current, 'oneoff', cl),
      income: categoryRows(current, 'income', cl),
      pass: categoryRows(current, 'pass', cl),
    }
  }, [current, c])
  // MO8 markers per category over the period: a dashboard budget applies / a conflict is open.
  const flags = useMemo(() => {
    const m = new Map<string, { dashboard: boolean; conflict: boolean }>()
    for (const l of current) {
      if (l.budgetFrom !== 'dashboard' && !l.conflict) continue
      const f = m.get(l.category) ?? { dashboard: false, conflict: false }
      if (l.budgetFrom === 'dashboard') f.dashboard = true
      if (l.conflict) f.conflict = true
      m.set(l.category, f)
    }
    return m
  }, [current])
  const inPeriod = (category: string) =>
    (conflicts.get(category) ?? []).filter((c) => c.month >= period.from && c.month <= period.to)
  const label = periodLabel(period)
  const short = shortLabel(period)
  const multiYear = period.from.slice(0, 4) !== period.to.slice(0, 4)
  const cLabel = c?.short ?? null
  // MO11: the current year to date gets a year-end projection and per-category budget forecasts.
  const newest = months[months.length - 1]!
  const ytd =
    sel.mode === 'year' &&
    period.from.endsWith('-01') &&
    period.to === newest &&
    !newest.endsWith('-12') &&
    projectionShown(newest, currentMonth())
  const year = Number(newest.slice(0, 4))
  const projection = useMemo(() => (ytd ? projectYear(lines, year, PROJECTION_WINDOW) : null), [ytd, lines, year])
  const forecasts = useMemo(() => {
    const m = new Map<string, string>()
    if (!ytd) return m
    for (const r of rows.spend) {
      const f = forecastBudget(lines, r.category, year, PROJECTION_WINDOW)
      if (f) m.set(r.category, forecastLabel(f, euro))
    }
    return m
  }, [ytd, rows.spend, lines, year])
  // MO13: the savings goal shows when the period is a year (whole or to date).
  const goalYear = sel.mode === 'year' ? Number(period.from.slice(0, 4)) : null
  const goal = goalYear === null ? null : goalFor(goals, goalYear)
  const projectionGoal = goalFor(goals, year)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {toggle}
        <div className="ml-auto w-full sm:w-96">
          <SegmentedTabs
            label="Vista"
            kind="choice"
            options={[
              { id: 'charts', label: 'Grafici' },
              { id: 'table', label: 'Tabella' },
              { id: 'trend', label: 'Nel tempo' },
            ]}
            value={view}
            onChange={setView}
          />
        </div>
      </div>
      {view === 'trend' ? (
        <MoneyTrends lines={lines} months={months} goals={goals} />
      ) : (
        <>
          <Controls sel={sel} set={set} months={months} period={period} />

          <section aria-label="Totali">
            <SectionTitle>
              {label}
              {c ? ` · confronto con ${c.label}` : ''}
            </SectionTitle>
            {cmp.empty && (
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400" data-testid="money-compare-note">
                Nessun dato per {cmp.empty.label}: niente confronto.
              </p>
            )}
            {c && c.period && c.covered < c.length && (
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400" data-testid="money-compare-note">
                Il confronto ha dati solo per {c.covered} {c.covered === 1 ? 'mese' : 'mesi'} su {c.length}.
              </p>
            )}
            <Tiles t={t} ct={ct} compareLabel={cLabel} goal={goal} />
            {goalYear !== null && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <Button variant="ghost" onClick={() => setGoalOpen(goalYear)}>
                  {goal ? `Obiettivo ${goalYear}` : `Imposta obiettivo ${goalYear}`}
                </Button>
                {goal?.inherited && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">ereditato dal {goal.fromYear}</span>
                )}
              </div>
            )}
            {projection && projection.remaining > 0 && (
              <ProjectionCard p={projection} window={PROJECTION_WINDOW} compact goal={projectionGoal} />
            )}
          </section>

          {view === 'charts' ? (
            <>
              <section aria-label="Mese per mese">
                <SectionTitle>Messo da parte, mese per mese</SectionTitle>
                <Card>
                  <MoneyMonthChart months={pMonths} values={values} label={short} compare={chartCompare} />
                </Card>
              </section>
              {goalYear !== null && sel.compare === 'yoy' && <YearVersus year={goalYear} lines={lines} />}
              <section aria-label="Uscite per categoria">
                <SectionTitle>Uscite per categoria · speso e budget ({label})</SectionTitle>
                <Card>
                  <MoneyCategories
                    rows={rows.spend}
                    compareLabel={cLabel}
                    multiYear={multiYear}
                    empty="Nessuna uscita nel periodo."
                    flags={flags}
                    onOpen={setEditing}
                    notes={forecasts}
                  />
                </Card>
              </section>
              <section aria-label="Una tantum">
                <SectionTitle>Una tantum (scala propria)</SectionTitle>
                <Card>
                  <MoneyCategories
                    rows={rows.oneoff}
                    compareLabel={cLabel}
                    multiYear={multiYear}
                    empty="Nessuna spesa una tantum nel periodo."
                    flags={flags}
                    onOpen={setEditing}
                  />
                </Card>
              </section>
            </>
          ) : (
            <Tables
              label={short}
              compareLabel={cLabel}
              months={pMonths}
              values={values}
              compare={chartCompare}
              rows={rows}
              multiYear={multiYear}
              flags={flags}
              onOpen={setEditing}
            />
          )}

          <MoneyAdjust
            t={t}
            ct={ct}
            compareLabel={cLabel}
            months={pMonths}
            values={values}
            multiYear={multiYear}
            label={short}
          />
          <PassBlock rows={rows.pass} compareLabel={cLabel} />
          <MoneyBudgetSheet
            category={editing}
            onClose={() => setEditing(null)}
            periodLabel={label}
            gbLines={editing === null ? [] : periodLines(raw, period).filter((l) => l.category === editing)}
            rules={editing === null ? [] : rules.filter((r) => r.category === editing)}
            conflicts={editing === null ? [] : inPeriod(editing)}
            months={months}
          />
          <MoneyGoalSheet year={goalOpen} onClose={() => setGoalOpen(null)} goals={goals} />
        </>
      )}

      <CopyBudgets rules={rules} />

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Dati da <code>monthly-totals.csv</code>: aggiorna con <code>npm run sync:soldi:link</code> e apri il link (
        <Link to="/soldi/import" className="underline">
          importa
        </Link>
        ).
      </p>
    </div>
  )
}

function PassBlock({ rows, compareLabel }: { rows: CategoryRow[]; compareLabel: string | null }) {
  if (rows.length === 0) return null
  return (
    <section aria-label="Prestiti e rimborsi">
      <SectionTitle>Prestiti e rimborsi (non contati)</SectionTitle>
      <Card className="space-y-1 text-sm">
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          Soldi prestati o anticipati e poi resi: né entrate né uscite. Netto del periodo (+ rientrato, − uscito).
        </p>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((r) => (
            <li key={r.category} className="flex items-baseline justify-between gap-3 py-1">
              <span className="min-w-0 truncate">
                <CategoryName name={r.category} />
              </span>
              <span className="shrink-0 tabular-nums">
                {r.value > 0 ? '+' : ''}
                {euro(r.value)}
                {compareLabel !== null && r.compare !== null && (
                  <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                    {compareLabel}: {euro(r.compare)}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}

import { CategoryName } from './CategoryName'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { MoneyBalance } from '../../lib/db'
import { Card } from '../../components/Card'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { monthSummary } from './balancesStats'
import type { BudgetedLine } from './moneyBudgets'
import type { Group } from './moneyGroups'
import { addMonths, currentMonth, monthLabel } from './moneyPeriod'
import { categoryRows, euro, keptOf, monthlyTotals, outOf, totalsOf, type CategoryRow } from './moneyStats'
import { MoneyMonthAdjust } from './MoneyAdjust'
import { MoneyMonthChart } from './MoneyMonthChart'
import { alertText, type MoneyStatus } from './budgetAlerts'
import { coveredDays, dataLabel, dayText } from './dataDate'
import { useMoneyStatus } from './moneyStatus'
import { useToday } from '../../lib/useToday'
import { ForecastRow } from './MoneyForecast'
import { UnusualRow } from './MoneyUnusual'
import { MUTED } from '../../components/text'
import { FoldRow, type MonthTab, NavButton, Tile } from './MoneyParts'
import { PALETTE } from './moneyStyle'
import { SpendTab } from './MoneySpendTab'
import { IncomeTab } from './MoneyIncomeTab'
import { NeedWantChart } from './MoneyNeedWantChart'

// Soldi month view (12/12/2026), the page's default: one month at a time with
// ‹ › navigation, three tiles (entrate, uscite, messo da parte + patrimonio),
// "Quanto mi resta" against the effective budgets (moneyBudgets.ts), and tabs
// Spese (donut Need/Want → macro → category, from the groups the link brings,
// moneyGroups.ts), Entrate (donut per source) and Andamento (12 months
// Need/Want and messo da parte). No comparisons here: they are at
// /soldi/confronta (owner, 2026-12-23). Local-first: everything comes from the lines on the device.
// MO20: a category row (Spese at the category level, Entrate) opens that
// month's transactions for it inline (MoneyTxList.tsx, one open at a time);
// its history page (MO14) is the chart button at the row's end.
// MO21: the tabs (MoneySpendTab, MoneyIncomeTab, MoneyNeedWantChart) and the small parts (MoneyParts)
// are shared with the year view (MoneyYear.tsx), which passes a year scope.
// MO25: an open spend category row has a "Budget" button and the over-budget chips of
// Quanto mi resta are buttons: both open the MO8 sheet for the shown month (Money.tsx).
// MO28: "Spese insolite" for the shown month (MoneyUnusual.tsx), under Quanto mi resta.
// MO27: the month in progress shows "A fine mese" (MoneyForecast.tsx) under the tiles.
// Gestione recap (MoneyAdjust.tsx): the month's net and entries, and the year so far, under Spese insolite.
// UR1 (2026-12-23, owner: the budget is second-order information): tiles first, then the tabs; Budget, A fine mese,
// Spese insolite and Gestione are closed rows of one card at the bottom (FoldRow).

interface Props {
  lines: readonly BudgetedLine[]
  groups: ReadonlyMap<string, Group>
  balances: readonly MoneyBalance[]
  months: readonly string[]
  month: string
  setMonth: (m: string) => void
  tab: MonthTab
  setTab: (t: MonthTab) => void
  /** The Mese | Anno switch, beside the navigation (MO21). */
  switcher?: ReactNode
  /** MO25: open the budget sheet of a category for the shown month. */
  onBudget?: ((category: string) => void) | undefined
}

export function MoneyMonth(props: Props) {
  const { lines, groups, balances, months, month, setMonth, tab, setTab } = props
  const today = useToday()
  const status = useMoneyStatus()
  const asOf = status?.asOf ?? null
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
  const ytdT = useMemo(() => {
    const from = `${month.slice(0, 4)}-01`
    return totalsOf(lines.filter((l) => l.month >= from && l.month <= month))
  }, [lines, month])
  const bal = useMemo(() => (balances.length ? monthSummary(balances, month) : null), [balances, month])
  const last12 = useMemo(() => Array.from({ length: 12 }, (_, k) => addMonths(month, k - 11)), [month])
  const kept = useMemo(() => monthlyTotals(lines, { from: last12[0]!, to: month }), [lines, last12, month])

  return (
    <div className={`space-y-4 ${PALETTE}`} data-testid="money-month">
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
            {/* A closed month imported before its end is not complete either. */}
            {asOf !== null && asOf.slice(0, 7) <= month && (
              <div className={MUTED} data-testid="money-data-date">
                {dataLabel(asOf, today)}
              </div>
            )}
          </div>
          <NavButton label="Mese successivo" disabled={i >= months.length - 1} onClick={() => setMonth(months[i + 1]!)}>
            ›
          </NavButton>
        </nav>
      </div>

      <Tiles t={t} bal={bal} />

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
          <Card>
            <h2 className="mb-2 text-sm font-semibold">Messo da parte, mese per mese</h2>
            <MoneyMonthChart months={last12} values={kept} label="Ultimi 12 mesi" compare={null} />
          </Card>
        </>
      )}

      <Card className="divide-y divide-slate-200 !p-0 dark:divide-slate-700" data-testid="money-month-more">
        <LeftRow rows={[...rows.spend, ...rows.oneoff]} month={month} status={status} onBudget={props.onBudget} />
        {month === currentMonth() && asOf !== null && <ForecastRow lines={lines} month={month} asOf={asOf} />}
        <UnusualRow key={month} month={month} />
        <MoneyMonthAdjust month={month} t={t} ytd={ytdT} />
      </Card>
    </div>
  )
}

function Tiles(props: { t: ReturnType<typeof totalsOf>; bal: ReturnType<typeof monthSummary> | null }) {
  const { t, bal } = props
  const out = outOf(t)
  const kept = keptOf(t)
  const pct = t.income > 0 ? Math.round((kept / t.income) * 100) : null
  const keptSub = [
    pct !== null ? `${pct}% delle entrate` : null,
    t.oneoff ? `senza una tantum ${euro(kept + t.oneoff)}` : null,
  ].filter(Boolean)
  return (
    <div className="grid grid-cols-3 gap-2" data-testid="money-month-tiles">
      <Tile label="Entrate" value={euro(t.income)} sub={null} />
      <Tile label="Uscite" value={euro(out)} sub={t.oneoff ? `di cui una tantum ${euro(t.oneoff)}` : null} />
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
            </Link>
          ) : null
        }
      />
    </div>
  )
}

/** "Budget" row: the month's budgets (dashboard rules or GreenBooks, as applied) against what went out. */
function LeftRow({
  rows,
  month,
  status,
  onBudget,
}: {
  rows: readonly CategoryRow[]
  month: string
  status: MoneyStatus | undefined
  onBudget?: ((category: string) => void) | undefined
}) {
  const today = useToday()
  const budgeted = rows.filter((r) => r.budget !== null && r.budget > 0)
  const isCur = month === currentMonth()
  // This month has no budgets and an earlier one had: "no alerts" would look like "all fine".
  const lastBudgeted = isCur ? status?.lastBudgeted : null
  if (budgeted.length === 0)
    return (
      <FoldRow
        title="Budget"
        testId="money-left"
        tone={lastBudgeted ? 'warn' : undefined}
        summary={lastBudgeted ? 'mancano questo mese' : 'nessuno'}
      >
        <p className={MUTED}>
          Nessun budget per {monthLabel(month)}.
          {lastBudgeted &&
            ` L'ultimo mese con i budget è ${monthLabel(lastBudgeted)}: finché mancano, qui non arrivano avvisi. Si mettono in GreenBooks.`}
        </p>
      </FoldRow>
    )
  const B = budgeted.reduce((a, r) => a + r.budget!, 0)
  const S = budgeted.reduce((a, r) => a + r.value, 0)
  const R = B - S
  // What is left is known at the data's date: the days to spread it on start there, that day included.
  const asOf = status?.asOf ?? today
  const { covered, days } = coveredDays(asOf, month)
  const daysLeft = days - Math.max(1, covered) + 1
  const span =
    asOf === today
      ? 'alla fine del mese, oggi compreso'
      : `dal ${dayText(covered ? asOf : `${month}-01`, today)} alla fine del mese`
  const over = budgeted.filter((r) => r.value > r.budget!).sort((a, b) => b.value - b.budget! - (a.value - a.budget!))
  // Spending faster than the month's pace (budgetAlerts.ts): only the month in progress has a pace.
  const fast = isCur ? (status?.alerts ?? []).filter((a) => a.state === 'fast') : []
  const near = budgeted
    .filter((r) => !fast.some((a) => a.category === r.category))
    .filter((r) => r.value <= r.budget! && r.value >= r.budget! * 0.8)
    .sort((a, b) => b.value / b.budget! - a.value / a.budget!)
  return (
    <FoldRow
      title="Budget"
      testId="money-left"
      tone={R < 0 ? 'bad' : fast.length > 0 ? 'warn' : undefined}
      summary={R >= 0 ? `${euro(R)} ${isCur ? 'rimasti' : 'avanzati'}` : `${euro(-R)} oltre`}
    >
      <p className={MUTED}>
        speso {euro(S)} di {euro(B)} nelle categorie con budget
      </p>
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
          ? `${daysLeft} ${daysLeft === 1 ? 'giorno' : 'giorni'} ${span}${R > 0 ? ` · ${euro(R / daysLeft)} al giorno` : ''}`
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
            <span
              key={r.category}
              className="flex min-h-10 items-center rounded-full bg-slate-100 px-3 text-xs dark:bg-slate-800"
            >
              <CategoryName name={r.category} />: {Math.round((r.value / r.budget!) * 100)}%
            </span>
          ))}
        </div>
      )}
      {fast.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm" aria-label="Troppo veloci">
          {fast.map((a) => (
            <li key={a.category}>
              <span aria-hidden="true">⏩ </span>
              {alertText(a, euro)}
            </li>
          ))}
        </ul>
      )}
    </FoldRow>
  )
}

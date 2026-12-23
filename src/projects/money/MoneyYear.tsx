import { CategoryName } from './CategoryName'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import type { BudgetedLine } from './moneyBudgets'
import type { Group } from './moneyGroups'
import { IncomeTab } from './MoneyIncomeTab'
import { NeedWantChart } from './MoneyNeedWantChart'
import { FoldRow, NavButton, Tile, type MonthTab } from './MoneyParts'
import { SpendTab } from './MoneySpendTab'
import { PALETTE } from './moneyStyle'
import { MoneyMonthChart } from './MoneyMonthChart'
import { SpendCalendar } from './MoneyYearExtras'
import { MONTHS_IT, addMonths } from './moneyPeriod'
import { spendTx } from './recurring'
import {
  budgetMonthsLabel,
  categoryRows,
  euro,
  euroCents,
  keptOf,
  monthlyTotals,
  outOf,
  totalsOf,
  type Totals,
} from './moneyStats'
import {
  kindIndex,
  navYears,
  spanLines,
  topSpend,
  yearBudgets,
  yearSpan,
  type YearBudgetRow,
  type YearSpan,
} from './yearView'
import { MUTED } from '../../components/text'

// Soldi year view (MO21), the page's "Anno" mode: ‹ year › over the years with
// data, three tiles (the year in progress runs January → today),
// the year budget per category, and the month view's tabs over the year:
// Spese (donut Need/Want → macro → category → the year's transactions, then
// the 10 biggest spend transactions), Entrate, Andamento (12 month bars, a tap
// opens that month in the month view). Pure logic in yearView.ts. Local-first:
// Dexie only.
// MO24: under Andamento, the spending calendar. What changed against the year
// before is at /soldi/confronta: comparisons stay apart from here (owner).
// UR1 (2026-12-23): the tiles open the page; the budget and the biggest spends are closed rows of one
// card at the bottom (FoldRow), whatever the tab, like the month view.

interface Props {
  lines: readonly BudgetedLine[]
  groups: ReadonlyMap<string, Group>
  /** The month navigation's months (up to the calendar month), oldest first. */
  months: readonly string[]
  year: number
  setYear: (y: number) => void
  tab: MonthTab
  setTab: (t: MonthTab) => void
  /** A bar tapped: show that month in the month view. */
  onOpenMonth: (month: string) => void
  switcher: ReactNode
}

const short = (m: string) => MONTHS_IT[Number(m.slice(5, 7)) - 1]!
const dayLabel = (date: string) => `${Number(date.slice(8, 10))} ${short(date.slice(0, 7))}`
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function MoneyYear(props: Props) {
  const { lines, groups, months, year, setYear, tab, setTab, onOpenMonth } = props
  const [now] = useState(() => new Date())
  const years = useMemo(() => navYears(months), [months])
  const i = years.indexOf(year)
  const span = useMemo(() => yearSpan(year, months, now), [year, months, now])
  const yLines = useMemo(() => spanLines(lines, span.from, span.to), [lines, span])
  const t = useMemo(() => totalsOf(yLines), [yLines])
  const rows = useMemo(
    () => ({
      spend: [...categoryRows(yLines, 'spend', null), ...categoryRows(yLines, 'oneoff', null)],
      income: categoryRows(yLines, 'income', null),
    }),
    [yLines],
  )
  const yearTx = useLiveQuery(
    () => db.moneyTransactions.where('month').between(`${year}-01`, `${year}-12`, true, true).toArray(),
    [year],
  )
  const kinds = useMemo(() => kindIndex(lines), [lines])
  const top = useMemo(
    () =>
      yearTx === undefined ? [] : topSpend(yearTx, year, groups, kinds, 10, span.inProgress ? dateKey(now) : null),
    [yearTx, year, groups, kinds, span, now],
  )
  const budgets = useMemo(() => yearBudgets(lines, span.from, span.to), [lines, span])
  const ubers = useMemo(() => new Map([...groups].map(([c, g]) => [c, g.uber])), [groups])
  const spend = useMemo(() => spendTx(yearTx ?? [], dateKey(now), kinds, ubers), [yearTx, now, kinds, ubers])
  const yearSpend = useMemo(() => spend.filter((t) => t.date.startsWith(`${year}-`)), [spend, year])
  const yearMonths = useMemo(() => Array.from({ length: 12 }, (_, k) => addMonths(`${year}-01`, k)), [year])
  const kept = useMemo(() => monthlyTotals(lines, { from: `${year}-01`, to: `${year}-12` }), [lines, year])
  const withData = useMemo(() => new Set(months), [months])

  return (
    <div className={`space-y-4 ${PALETTE}`} data-testid="money-year">
      <div className="flex items-center gap-2">
        {props.switcher}
        <nav
          aria-label="Anno mostrato"
          className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-800/50"
        >
          <NavButton label="Anno precedente" disabled={i <= 0} onClick={() => setYear(years[i - 1]!)}>
            ‹
          </NavButton>
          <div className="text-center">
            <div className="text-base font-semibold" data-testid="money-year-label">
              {year}
            </div>
            <div className={MUTED}>{span.inProgress ? 'anno in corso' : 'anno chiuso'}</div>
          </div>
          <NavButton label="Anno successivo" disabled={i >= years.length - 1} onClick={() => setYear(years[i + 1]!)}>
            ›
          </NavButton>
        </nav>
      </div>

      <YearTiles t={t} />

      <SegmentedTabs
        label="Vista dell'anno"
        kind="choice"
        options={[
          { id: 'spese', label: 'Spese' },
          { id: 'entrate', label: 'Entrate' },
          { id: 'andamento', label: 'Andamento' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'spese' && <SpendTab key={year} rows={rows.spend} groups={groups} scope={{ year }} />}
      {tab === 'entrate' && <IncomeTab key={year} rows={rows.income} scope={{ year }} />}
      {tab === 'andamento' && (
        <>
          <Card>
            <NeedWantChart
              lines={lines}
              groups={groups}
              months={yearMonths}
              title={`Mese per mese, ${year}`}
              testId="money-year-bars"
              onPick={onOpenMonth}
              canPick={(m) => withData.has(m)}
            />
          </Card>
          <SpendCalendar key={year} year={year} spend={yearSpend} today={dateKey(now)} />
          <Card>
            <h2 className="mb-2 text-sm font-semibold">Messo da parte, mese per mese</h2>
            <MoneyMonthChart months={yearMonths} values={kept} label={String(year)} compare={null} />
          </Card>
        </>
      )}

      <Card className="divide-y divide-slate-200 !p-0 dark:divide-slate-700" data-testid="money-year-more">
        <YearBudgetRows rows={budgets} span={span} />
        <TopSpendRow year={year} tx={yearTx} top={top} />
      </Card>
    </div>
  )
}

function YearTiles({ t }: { t: Totals }) {
  const kept = keptOf(t)
  const pct = t.income > 0 ? Math.round((kept / t.income) * 100) : null
  return (
    <div className="grid grid-cols-3 gap-2" data-testid="money-year-tiles">
      <Tile label="Entrate" value={euro(t.income)} sub={null} />
      <Tile label="Uscite" value={euro(outOf(t))} sub={t.oneoff ? `di cui una tantum ${euro(t.oneoff)}` : null} />
      <Tile
        label="Messo da parte"
        value={euro(kept)}
        tone={kept < 0 ? 'bad' : 'good'}
        sub={pct !== null ? `${pct}% delle entrate` : null}
      />
    </div>
  )
}

const SHOWN_BUDGETS = 6

/** The year budget per category: spent in the budget months against the sum of their effective budgets. */
function YearBudgetRows({ rows, span }: { rows: readonly YearBudgetRow[]; span: YearSpan }) {
  const [all, setAll] = useState(false)
  if (rows.length === 0)
    return (
      <FoldRow title="Budget" testId="money-year-budgets" summary="nessuno">
        <p className={MUTED}>Nessun budget nel {span.year}.</p>
      </FoldRow>
    )
  const B = rows.reduce((a, r) => a + r.budget, 0)
  const S = rows.reduce((a, r) => a + r.spent, 0)
  const shown = all ? rows : rows.slice(0, SHOWN_BUDGETS)
  return (
    <FoldRow
      title="Budget"
      testId="money-year-budgets"
      tone={S > B ? 'bad' : undefined}
      summary={S <= B ? `${euro(B - S)} ${span.inProgress ? 'rimasti' : 'avanzati'}` : `${euro(S - B)} oltre`}
    >
      <p className={MUTED}>
        speso {euro(S)} di {euro(B)} in {rows.length} {rows.length === 1 ? 'categoria' : 'categorie'}
      </p>
      <ul className="mt-2 space-y-2" aria-label="Budget per categoria">
        {shown.map((r) => {
          const over = r.over > 0
          const partial = budgetMonthsLabel(r)
          return (
            <li key={r.category} data-testid="money-year-budget-row">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">
                  <CategoryName name={r.category} />
                  {partial && <span className={MUTED}> (budget {partial})</span>}
                </span>
                <span className={`shrink-0 tabular-nums ${over ? 'text-red-600 dark:text-red-400' : ''}`}>
                  {Math.round(r.used * 100)}%
                </span>
              </div>
              <div
                className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                role="meter"
                aria-label={`Budget ${r.category}`}
                aria-valuemin={0}
                aria-valuemax={r.budget}
                aria-valuenow={Math.max(0, Math.min(r.spent, r.budget))}
              >
                <div
                  className={`h-full rounded-full ${over ? 'bg-red-500' : 'bg-(color:--accent)'}`}
                  style={{ width: `${Math.max(0, Math.min(100, r.used * 100))}%` }}
                />
              </div>
              <div className={`mt-0.5 ${MUTED}`}>
                {euro(r.spent)} di {euro(r.budget)}
                {over && <span className="text-red-600 dark:text-red-400"> · +{euro(r.over)} oltre</span>}
              </div>
            </li>
          )
        })}
      </ul>
      {rows.length > SHOWN_BUDGETS && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className={`mt-2 min-h-10 rounded-lg px-2 text-sm font-medium text-slate-600 underline underline-offset-2 dark:text-slate-300 ${FOCUS_RING}`}
        >
          {all ? 'Mostra meno' : `Mostra tutte (${rows.length})`}
        </button>
      )}
      <p className={`mt-1.5 ${MUTED}`}>
        Conta solo i mesi con un budget.
        {span.inProgress ? ` Anno in corso: budget sommati da gennaio a ${short(span.to)} compreso.` : ''}
      </p>
    </FoldRow>
  )
}

function TopSpendRow({
  year,
  tx,
  top,
}: {
  year: number
  tx: readonly unknown[] | undefined
  top: ReturnType<typeof topSpend>
}) {
  return (
    <FoldRow
      title="Spese più grandi"
      testId="money-year-top"
      summary={
        tx === undefined
          ? ''
          : tx.length === 0
            ? 'servono le transazioni'
            : top[0]
              ? `${top[0].title || top[0].category} ${euro(-top[0].amount)}`
              : 'nessuna'
      }
    >
      {tx === undefined ? null : tx.length === 0 ? (
        <p className={`mt-1 ${MUTED}`} data-testid="money-year-top-none">
          Nessuna transazione importata per il {year}. Sul Mac, in ~/life: _sync/greenbooks-sync.sh (oppure{' '}
          <code>npm run sync:transazioni:link -- --open</code> nel dashboard), poi Importa.
        </p>
      ) : top.length === 0 ? (
        <p className={`mt-1 ${MUTED}`}>Nessuna spesa nel {year}.</p>
      ) : (
        <>
          <ol className="mt-1 divide-y divide-slate-200 dark:divide-slate-700">
            {top.map((t) => (
              <li key={t.id} data-testid="money-year-top-row">
                <Link
                  to={`/soldi/categoria/${encodeURIComponent(t.category)}`}
                  className={`flex min-h-11 items-start gap-2 rounded-lg px-1 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${FOCUS_RING}`}
                >
                  <span className={`w-12 shrink-0 pt-0.5 tabular-nums ${MUTED}`}>{dayLabel(t.date)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm break-words">{t.title || '—'}</span>
                    <span className={`block truncate ${MUTED}`}>
                      <CategoryName name={t.category} />
                    </span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums">−{euroCents(-t.amount)}</span>
                </Link>
              </li>
            ))}
          </ol>
          <p className={`mt-1.5 ${MUTED}`}>
            Senza debiti e Gestione; l'affitto resta. Tocca una riga per lo storico della sua categoria.
          </p>
        </>
      )}
    </FoldRow>
  )
}

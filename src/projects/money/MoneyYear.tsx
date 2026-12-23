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
import { SpendCalendar, YearChangesRow } from './MoneyYearExtras'
import { MONTHS_IT, addMonths, monthLabel } from './moneyPeriod'
import { spendTx } from './recurring'
import { spanTx } from './yearChanges'
import { budgetMonthsLabel, categoryRows, euro, euroCents, keptOf, outOf, totalsOf, type Totals } from './moneyStats'
import {
  kindIndex,
  navYears,
  spanLines,
  topSpend,
  yearBudgets,
  yearComparison,
  yearSpan,
  type YearBudgetRow,
  type YearCompare,
  type YearSpan,
} from './yearView'
import { MUTED } from '../../components/text'

// Soldi year view (MO21), the page's "Anno" mode: ‹ year › over the years with
// data, three tiles with the same span of the year before beside them (the
// year in progress runs January → today; its month in progress a year before
// is counted to the same day from the transactions when they are imported),
// the year budget per category, and the month view's tabs over the year:
// Spese (donut Need/Want → macro → category → the year's transactions, then
// the 10 biggest spend transactions), Entrate, Andamento (12 month bars, a tap
// opens that month in the month view). Pure logic in yearView.ts. Local-first:
// Dexie only.
// MO24: under Spese, what changed against the same span of the year before
// (per category, then its payees); under Andamento, the spending calendar.
// UR1 (2026-12-23): the tiles open the page; the budget, what changed and the biggest spends are closed rows of one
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
  trend: ReactNode
  switcher: ReactNode
}

const signed = (c: number) => `${c >= 0 ? '+' : '−'}${euro(Math.abs(c))}`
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
  // The month in progress a year before: its transactions, to count it to the same day.
  const prevMonth = span.day === null ? null : addMonths(span.to, -12)
  const prevMonthTx = useLiveQuery(
    () => (prevMonth === null ? [] : db.moneyTransactions.where('month').equals(prevMonth).toArray()),
    [prevMonth],
  )
  const yearTx = useLiveQuery(
    () => db.moneyTransactions.where('month').between(`${year}-01`, `${year}-12`, true, true).toArray(),
    [year],
  )
  const cmp = useMemo(
    () => (prevMonthTx === undefined ? undefined : yearComparison(lines, prevMonthTx, span)),
    [lines, prevMonthTx, span],
  )
  const kinds = useMemo(() => kindIndex(lines), [lines])
  const top = useMemo(
    () =>
      yearTx === undefined ? [] : topSpend(yearTx, year, groups, kinds, 10, span.inProgress ? dateKey(now) : null),
    [yearTx, year, groups, kinds, span, now],
  )
  const budgets = useMemo(() => yearBudgets(lines, span.from, span.to), [lines, span])
  // MO24: the spend transactions of this year and the year before.
  const twoYearsTx = useLiveQuery(
    () =>
      db.moneyTransactions
        .where('month')
        .between(`${year - 1}-01`, `${year}-12`, true, true)
        .toArray(),
    [year],
  )
  const ubers = useMemo(() => new Map([...groups].map(([c, g]) => [c, g.uber])), [groups])
  const spend = useMemo(
    () => (twoYearsTx === undefined ? undefined : spendTx(twoYearsTx, dateKey(now), kinds, ubers)),
    [twoYearsTx, now, kinds, ubers],
  )
  const changeTx = useMemo(() => (spend === undefined ? undefined : spanTx(spend, span)), [spend, span])
  const yearSpend = useMemo(() => (spend ?? []).filter((t) => t.date.startsWith(`${year}-`)), [spend, year])
  const prevRows = useMemo(
    () => (cmp ? [...categoryRows(cmp.lines, 'spend', null), ...categoryRows(cmp.lines, 'oneoff', null)] : null),
    [cmp],
  )
  const yearMonths = useMemo(() => Array.from({ length: 12 }, (_, k) => addMonths(`${year}-01`, k)), [year])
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

      <YearTiles t={t} cmp={cmp ?? null} span={span} />
      <SpanNote span={span} cmp={cmp} now={now} />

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
          {props.trend}
        </>
      )}

      <Card className="divide-y divide-slate-200 !p-0 dark:divide-slate-700" data-testid="money-year-more">
        <YearBudgetRows rows={budgets} span={span} />
        <YearChangesRow key={year} year={year} cur={rows.spend} prev={prevRows} tx={changeTx} />
        <TopSpendRow year={year} tx={yearTx} top={top} />
      </Card>
    </div>
  )
}

/** What the tiles cover and what they are compared with, in words. */
function SpanNote({ span, cmp, now }: { span: YearSpan; cmp: YearCompare | null | undefined; now: Date }) {
  const prev = span.year - 1
  const what = !span.inProgress
    ? `Anno intero, confrontato con il ${prev}.`
    : span.day !== null
      ? `Da gennaio a oggi (${now.getDate()} ${short(span.to)}), confrontato con lo stesso periodo del ${prev}.`
      : `Da gennaio a ${short(span.to)} (l'ultimo mese con dati), confrontato con lo stesso periodo del ${prev}.`
  return (
    <div className="space-y-0.5" data-testid="money-year-compare">
      <p className={MUTED}>{what}</p>
      {cmp === null && <p className={MUTED}>Nessun dato per il {prev}: niente confronto.</p>}
      {cmp && cmp.covered < cmp.length && (
        <p className={MUTED}>
          Il {prev} ha dati solo per {cmp.covered} {cmp.covered === 1 ? 'mese' : 'mesi'} su {cmp.length}.
        </p>
      )}
      {cmp?.partial && (
        <p className={MUTED} data-testid="money-year-partial">
          {cmp.partial.source === 'tx'
            ? `${monthLabel(cmp.partial.month)} contato fino al ${cmp.partial.day}, dalle transazioni.`
            : `${monthLabel(cmp.partial.month)} contato per intero: nessuna transazione importata per quel mese.`}
        </p>
      )}
    </div>
  )
}

function Versus({ label, now, before }: { label: string; now: number; before: number }) {
  return (
    <>
      <span className="mt-0.5 block">
        {label}: {euro(before)}
      </span>
      <span className="block tabular-nums">{signed(now - before)}</span>
    </>
  )
}

function YearTiles({ t, cmp, span }: { t: Totals; cmp: YearCompare | null; span: YearSpan }) {
  const out = outOf(t)
  const kept = keptOf(t)
  const pct = t.income > 0 ? Math.round((kept / t.income) * 100) : null
  const c = cmp?.totals ?? null
  const label = span.inProgress ? `stesso periodo ${span.year - 1}` : String(span.year - 1)
  const cKept = c ? keptOf(c) : 0
  const cPct = c && c.income > 0 ? Math.round((cKept / c.income) * 100) : null
  return (
    <div className="grid grid-cols-3 gap-2" data-testid="money-year-tiles">
      <Tile
        label="Entrate"
        value={euro(t.income)}
        sub={c ? <Versus label={label} now={t.income} before={c.income} /> : null}
      />
      <Tile
        label="Uscite"
        value={euro(out)}
        sub={
          <>
            {t.oneoff ? <span className="block">di cui una tantum {euro(t.oneoff)}</span> : null}
            {c ? <Versus label={label} now={out} before={outOf(c)} /> : null}
          </>
        }
      />
      <Tile
        label="Messo da parte"
        value={euro(kept)}
        tone={kept < 0 ? 'bad' : 'good'}
        sub={
          <>
            {pct !== null ? <span className="block">{pct}% delle entrate</span> : null}
            {c ? (
              <>
                <span className="mt-0.5 block">
                  {label}: {euro(cKept)}
                  {cPct !== null ? ` (${cPct}%)` : ''}
                </span>
                <span className="block tabular-nums">{signed(kept - cKept)}</span>
              </>
            ) : null}
          </>
        }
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

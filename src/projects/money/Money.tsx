import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  db,
  type MoneyBalance,
  type MoneyBudget,
  type MoneyBudgetChoice,
  type MoneyGoal,
  type MoneyTotal,
} from '../../lib/db'
import { sync } from '../../lib/moneySync'
import { EmptyState } from '../../components/EmptyState'
import { PageHeader } from '../../components/PageHeader'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { SyncCard } from '../../components/SyncCard'
import { MoneyBudgetSheet } from './MoneyBudgetSheet'
import { applyBudgets } from './moneyBudgets'
import { MoneyMonth } from './MoneyMonth'
import type { MonthTab } from './MoneyParts'
import { MoneyYear } from './MoneyYear'
import { navYears } from './yearView'
import { groupIndex } from './moneyGroups'
import { availableMonths, currentMonth, monthLabel } from './moneyPeriod'
import { MoneyPeriods } from './MoneyPeriods'

// Soldi (/soldi): monthly totals per GreenBooks category, mirrored from
// ~/life/money/data/monthly-totals.csv by the import link (npm run
// sync:soldi:link → /soldi/import). The totals are read-only here: the CSV is
// the source of truth. Budgets (MO8): GreenBooks budgets come with the CSV, and
// a tap on a category sets dashboard budgets on top (moneyBudgets.ts
// applyBudgets, applied right after the "escludi il mese in corso" filter, so
// every view below sees the effective budget). Local-first: reads Dexie, works
// offline and signed out.
//
// 12/12/2026: the page opens on one month (MoneyMonth.tsx: ‹ › navigation,
// tiles, "Quanto mi resta", Spese/Entrate donuts by Need/Want → macro →
// category). The period views (filters, comparison, Grafici/Tabella/Andamento)
// that used to open the page now live under the month view's Andamento tab
// (MoneyPeriods.tsx).
// MO21: a Mese | Anno switch beside the navigation; Anno (MoneyYear.tsx) keeps
// its mode and year in the URL (#/soldi?vista=anno&anno=2025), so a reload or
// coming back from a category page keeps them. Mese stays at plain #/soldi.

const PAGE_LINK =
  'inline-flex min-h-10 items-center text-sm font-medium text-slate-600 underline underline-offset-2 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'

export function Money() {
  const lines = useLiveQuery(() => db.moneyTotals.toArray())
  const rules = useLiveQuery(() => db.moneyBudgets.toArray())
  const choices = useLiveQuery(() => db.moneyBudgetChoices.toArray())
  const goals = useLiveQuery(() => db.moneyGoals.toArray())
  const balances = useLiveQuery(() => db.moneyBalances.toArray())
  return (
    <div>
      <PageHeader emoji="💶" title="Soldi" subtitle="Entrate, uscite e messo da parte, da GreenBooks." />
      <SyncCard sync={sync} />
      <div className="mt-3 flex flex-wrap gap-x-5">
        <Link to="/soldi/patrimonio" className={PAGE_LINK}>
          Patrimonio: saldi dei conti →
        </Link>
        <Link to="/soldi/ricorrenti" className={PAGE_LINK}>
          Ricorrenti →
        </Link>
        <Link to="/soldi/beneficiari" className={PAGE_LINK}>
          Beneficiari →
        </Link>
        <Link to="/soldi/cerca" className={PAGE_LINK}>
          Cerca →
        </Link>
        <Link to="/soldi/transazioni/import" className={PAGE_LINK}>
          Importa transazioni →
        </Link>
      </div>
      {lines === undefined ||
      rules === undefined ||
      choices === undefined ||
      goals === undefined ||
      balances === undefined ? null : lines.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            emoji="💶"
            title="Ancora nessun dato"
            hint="Apri il link stampato da npm run sync:soldi:link (in ~/life) per importare i totali mensili."
          />
        </div>
      ) : (
        <MoneyMonthBody lines={lines} rules={rules} choices={choices} goals={goals} balances={balances} />
      )}
    </div>
  )
}

/** The month view (default) with the period views under its Andamento tab. */
function MoneyMonthBody(props: {
  lines: MoneyTotal[]
  rules: MoneyBudget[]
  choices: MoneyBudgetChoice[]
  goals: MoneyGoal[]
  balances: MoneyBalance[]
}) {
  const { lines, rules, choices, goals, balances } = props
  const groups = useMemo(() => groupIndex(lines), [lines])
  const appliedAll = useMemo(() => {
    const newest = lines.reduce((m, l) => (l.month > m ? l.month : m), '')
    return applyBudgets(lines, rules, choices, newest)
  }, [lines, rules, choices])
  const applied = appliedAll.lines
  // MO25: the budget sheet opened from the month view, for the shown month.
  const [budgetCat, setBudgetCat] = useState<string | null>(null)
  // Months to page through: up to this month (the CSV can hold scheduled future rows).
  const navMonths = useMemo(() => {
    const all = availableMonths(applied)
    const cur = currentMonth()
    const upToNow = all.filter((m) => m <= cur)
    return upToNow.length ? upToNow : all
  }, [applied])
  // The period views start from the newest month up to now: scheduled future rows (a loan instalment in
  // GreenBooks) would make them open on next year, all zeros.
  const pastLines = useMemo(() => {
    const last = navMonths[navMonths.length - 1]!
    return lines.filter((l) => l.month <= last)
  }, [lines, navMonths])
  const [tab, setTab] = useState<MonthTab>('spese')
  const [params, setParams] = useSearchParams()
  // MO31: the month shown in Mese mode lives in the URL (?mese=YYYY-MM), so a reload keeps it.
  const month = params.get('mese')
  const setMonth = (m: string) => setParams({ mese: m }, { replace: true })
  const shown = month !== null && navMonths.includes(month) ? month : navMonths[navMonths.length - 1]!
  const years = useMemo(() => navYears(navMonths), [navMonths])
  const yearMode = params.get('vista') === 'anno'
  const asked = Number(params.get('anno'))
  const year = years.includes(asked) ? asked : Number(shown.slice(0, 4))
  // The Anno view keeps ?mese, so back to Mese in the same year returns to that month.
  const keep = month ? { mese: month } : {}
  const toYear = (y: number) => setParams({ vista: 'anno', anno: String(y), ...keep }, { replace: true })
  const toMonth = (m: string | null) => setParams(m === null ? keep : { mese: m }, { replace: true })
  const switcher = (
    <SegmentedTabs
      label="Mostra per"
      kind="choice"
      className="flex shrink-0 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
      options={[
        { id: 'mese', label: 'Mese' },
        { id: 'anno', label: 'Anno' },
      ]}
      value={yearMode ? 'anno' : 'mese'}
      // Back to Mese from another year: that year's newest month.
      onChange={(v) =>
        v === 'anno'
          ? toYear(Number(shown.slice(0, 4)))
          : toMonth(
              year === Number(shown.slice(0, 4)) ? null : (navMonths.filter((m) => m < `${year + 1}`).at(-1) ?? null),
            )
      }
    />
  )
  const trend = <MoneyPeriods lines={pastLines} rules={rules} choices={choices} goals={goals} />
  if (yearMode)
    return (
      <MoneyYear
        lines={applied}
        groups={groups}
        months={navMonths}
        year={year}
        setYear={toYear}
        tab={tab}
        setTab={setTab}
        onOpenMonth={(m) => {
          toMonth(m)
          window.scrollTo({ top: 0 })
        }}
        trend={trend}
        switcher={switcher}
      />
    )
  return (
    <>
      <MoneyMonth
        lines={applied}
        groups={groups}
        balances={balances}
        months={navMonths}
        month={shown}
        setMonth={setMonth}
        tab={tab}
        setTab={setTab}
        trend={trend}
        switcher={switcher}
        onBudget={setBudgetCat}
      />
      <MoneyBudgetSheet
        category={budgetCat}
        onClose={() => setBudgetCat(null)}
        periodLabel={monthLabel(shown)}
        gbLines={lines.filter((l) => l.month === shown && l.category === budgetCat)}
        rules={rules.filter((r) => r.category === budgetCat)}
        conflicts={(budgetCat === null ? [] : (appliedAll.conflicts.get(budgetCat) ?? [])).filter(
          (c) => c.month === shown,
        )}
        months={navMonths}
      />
    </>
  )
}

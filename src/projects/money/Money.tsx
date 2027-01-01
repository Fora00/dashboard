import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type MoneyBalance, type MoneyBudget, type MoneyBudgetChoice, type MoneyTotal } from '../../lib/db'
import { useListParams } from '../../lib/listState'
import { sync } from '../../lib/moneySync'
import { buttonClass } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { MoreMenu } from '../../components/MoreMenu'
import { PageHeader } from '../../components/PageHeader'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { MoneyBudgetSheet } from './MoneyBudgetSheet'
import { applyBudgets } from './moneyBudgets'
import { MoneyMonth } from './MoneyMonth'
import type { MonthTab } from './MoneyParts'
import { MoneyYear } from './MoneyYear'
import { navYears } from './yearView'
import { groupIndex } from './moneyGroups'
import { useMoneyBalances, useMoneyTotals } from './useMoneyRows'
import { availableMonths, monthLabel } from './moneyPeriod'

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
// that used to open the page are at /soldi/confronta (MoneyCompare.tsx, UR1:
// comparisons stay apart from the default, which is the current period only).
// MO21: a Mese | Anno switch beside the navigation; Anno (MoneyYear.tsx) keeps
// its mode and year in the URL (#/soldi?vista=anno&anno=2025), so a reload or
// coming back from a category page keeps them. Mese stays at plain #/soldi.
// RV13: the tab (?scheda=), the level of Spese (?dove=) and the open category (?cat=) are in the URL too: Back
// from a category page finds the month as it was.
// UR1 (2026-12-23): Cerca and the other pages are in the header (⋯).

export function Money() {
  const lines = useMoneyTotals()
  const rules = useLiveQuery(() => db.moneyBudgets.toArray())
  const choices = useLiveQuery(() => db.moneyBudgetChoices.toArray())
  const balances = useMoneyBalances()
  return (
    <div>
      <PageHeader sync={sync} emoji="💶" title="Soldi">
        <div className="flex items-center gap-2">
          <Link to="/soldi/cerca" className={buttonClass('ghost')}>
            Cerca
          </Link>
          <MoreMenu
            items={[
              { label: 'Patrimonio', to: '/soldi/patrimonio' },
              { label: 'Confronta periodi', to: '/soldi/confronta' },
              { label: 'Ricorrenti', to: '/soldi/ricorrenti' },
              { label: 'Beneficiari', to: '/soldi/beneficiari' },
              { label: 'Importa transazioni', to: '/soldi/transazioni/import' },
            ]}
          />
        </div>
      </PageHeader>
      {lines === undefined ||
      rules === undefined ||
      choices === undefined ||
      balances === undefined ? null : lines.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            emoji="💶"
            title="Ancora nessun dato"
            hint="Apri il link stampato da npm run sync:soldi:link (in ~/life) per importare i totali mensili."
          />
        </div>
      ) : (
        <MoneyMonthBody lines={lines} rules={rules} choices={choices} balances={balances} />
      )}
    </div>
  )
}

/** Another period or tab opens at the top level, every category closed. */
const TOP = { dove: null, cat: null }

/** The month view (default) or the year view. */
function MoneyMonthBody(props: {
  lines: MoneyTotal[]
  rules: MoneyBudget[]
  choices: MoneyBudgetChoice[]
  balances: MoneyBalance[]
}) {
  const { lines, rules, choices, balances } = props
  const groups = useMemo(() => groupIndex(lines), [lines])
  const appliedAll = useMemo(() => {
    const newest = lines.reduce((m, l) => (l.month > m ? l.month : m), '')
    return applyBudgets(lines, rules, choices, newest)
  }, [lines, rules, choices])
  const applied = appliedAll.lines
  // MO25: the budget sheet opened from the month view, for the shown month.
  const [budgetCat, setBudgetCat] = useState<string | null>(null)
  const navMonths = useMemo(() => availableMonths(applied), [applied])
  const [params, change] = useListParams()
  const asked = params.get('scheda')
  const tab: MonthTab = asked === 'entrate' || asked === 'andamento' ? asked : 'spese'
  const setTab = (t: MonthTab) => change({ scheda: t === 'spese' ? null : t, ...TOP })
  // MO31: the month shown in Mese mode lives in the URL (?mese=YYYY-MM), so a reload keeps it.
  const month = params.get('mese')
  const setMonth = (m: string) => change({ mese: m, ...TOP })
  const shown = month !== null && navMonths.includes(month) ? month : navMonths[navMonths.length - 1]!
  const years = useMemo(() => navYears(navMonths), [navMonths])
  const yearMode = params.get('vista') === 'anno'
  const askedYear = Number(params.get('anno'))
  const year = years.includes(askedYear) ? askedYear : Number(shown.slice(0, 4))
  // The Anno view keeps ?mese, so back to Mese in the same year returns to that month.
  const toYear = (y: number) => change({ vista: 'anno', anno: String(y), ...TOP })
  const toMonth = (m: string | null) => change({ vista: null, anno: null, mese: m ?? month, ...TOP })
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

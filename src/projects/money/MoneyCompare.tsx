import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { EmptyState } from '../../components/EmptyState'
import { PageHeader } from '../../components/PageHeader'
import { currentMonth } from './moneyPeriod'
import { MoneyPeriods } from './MoneyPeriods'
import { PALETTE } from './moneyStyle'

// Confronta periodi (/soldi/confronta, UR1 2026-12-23). Owner: comparisons stay apart from the default pages, which
// show the current period only. So everything set against another period is here: the period views (filters,
// comparison, Grafici / Tabella / Nel tempo, MoneyPeriods.tsx) and, for a year against the year before, what changed
// per category and payee (MoneyYearVersus.tsx). Local-first: Dexie only.

export function MoneyCompare() {
  const all = useLiveQuery(() => db.moneyTotals.toArray())
  const rules = useLiveQuery(() => db.moneyBudgets.toArray())
  const choices = useLiveQuery(() => db.moneyBudgetChoices.toArray())
  const goals = useLiveQuery(() => db.moneyGoals.toArray())
  // Scheduled future rows (a loan instalment in GreenBooks) would open the page on next year, all zeros.
  const lines = useMemo(() => {
    const cur = currentMonth()
    const past = (all ?? []).filter((l) => l.month <= cur)
    return past.length ? past : (all ?? [])
  }, [all])
  return (
    <div>
      <PageHeader emoji="⚖️" title="Confronta periodi" back={{ to: '/soldi', label: 'Soldi' }} />
      {all === undefined || rules === undefined || choices === undefined || goals === undefined ? null : all.length ===
        0 ? (
        <EmptyState
          emoji="⚖️"
          title="Ancora nessun dato"
          hint="Apri il link stampato da npm run sync:soldi:link (in ~/life) per importare i totali mensili."
        />
      ) : (
        <div className={PALETTE} data-testid="money-compare">
          <MoneyPeriods lines={lines} rules={rules} choices={choices} goals={goals} />
        </div>
      )}
    </div>
  )
}

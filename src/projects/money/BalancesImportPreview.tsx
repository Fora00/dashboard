import { useState } from 'react'
import type { BalanceMonthDiff, BalanceMonthStatus, BalancesImportPlan } from './balancesDiff'
import { monthLabel } from './moneyPeriod'
import { euro } from './moneyStats'

// The preview of a Patrimonio import link (summary, the months as nuovo /
// cambiato / invariato / da svuotare with the month's total before → after),
// shared by /soldi/patrimonio/import (MoneyBalancesImport.tsx) and the import
// hub (/import). Renders only: planning and writing stay with the page.

const STATUS: Record<BalanceMonthStatus, { label: string; cls: string }> = {
  added: { label: '+ nuovo', cls: 'text-sky-700 dark:text-sky-400' },
  changed: { label: '~ cambiato', cls: 'text-amber-700 dark:text-amber-400' },
  removed: { label: '− da svuotare', cls: 'text-rose-700 dark:text-rose-400' },
  unchanged: { label: 'invariato', cls: 'text-slate-500 dark:text-slate-400' },
}

export function BalancesImportPreview({ plan }: { plan: BalancesImportPlan }) {
  const [showSame, setShowSame] = useState(false)
  const count = (s: BalanceMonthStatus) => plan.months.filter((m) => m.status === s).length
  return (
    <>
      <p className="text-sm font-medium" data-testid="balances-import-summary">
        {monthLabel(plan.from)} → {monthLabel(plan.to)}: {count('added')} nuovi, {count('changed')} cambiati,{' '}
        {count('unchanged')} invariati{count('removed') > 0 ? `, ${count('removed')} da svuotare` : ''}
      </p>
      <ul className="space-y-1.5">
        {plan.months
          .filter((m) => showSame || m.status !== 'unchanged')
          .map((m) => (
            <MonthRow key={m.month} m={m} />
          ))}
      </ul>
      {count('unchanged') > 0 && (
        <button
          type="button"
          className="min-h-10 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
          onClick={() => setShowSame(!showSame)}
        >
          {showSame ? 'Nascondi i mesi invariati' : `Mostra i mesi invariati (${count('unchanged')})`}
        </button>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Il CSV comanda: ogni mese del link sostituisce quello salvato (i conti spariti vengono tolti). I mesi fuori da
        questo intervallo non cambiano.
      </p>
    </>
  )
}

function MonthRow({ m }: { m: BalanceMonthDiff }) {
  const s = STATUS[m.status]
  const detail = [
    m.added && `${m.added} nuovi`,
    m.changed && `${m.changed} cambiati`,
    m.removed && `${m.removed} tolti`,
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <li
      className="flex min-h-10 flex-wrap items-center gap-x-3 rounded-xl border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700"
      data-testid="balances-import-row"
    >
      <span className="w-20 font-medium">{monthLabel(m.month)}</span>
      <span className={`text-xs font-semibold ${s.cls}`}>{s.label}</span>
      <span className="ml-auto text-xs tabular-nums">
        {m.before !== null && m.status !== 'unchanged' && (
          <span className="text-slate-500 line-through dark:text-slate-400">{euro(m.before)}</span>
        )}
        {m.before !== null && m.after !== null && m.status !== 'unchanged' && ' → '}
        {m.after !== null ? euro(m.after) : '—'}
      </span>
      {detail && <span className="w-full text-xs text-slate-500 dark:text-slate-400">conti: {detail}</span>}
    </li>
  )
}

import { useState } from 'react'
import { txPlanTotals, type TxImportPlan, type TxMonthDiff, type TxMonthStatus } from './txDiff'
import { monthLabel } from './moneyPeriod'

// The preview of a transactions import link (MO20): summary (months, then
// transactions new / changed / removed, counted by content, see txDiff.ts) and
// the months as nuovo / cambiato / invariato / da svuotare with the month's
// count before → after. Shared by /soldi/transazioni/import (MoneyTxImport.tsx)
// and the import hub (/import). Renders only: planning and writing stay with
// the page. Never shows a title, a note or an amount.

const STATUS: Record<TxMonthStatus, { label: string; cls: string }> = {
  added: { label: '+ nuovo', cls: 'text-sky-700 dark:text-sky-400' },
  changed: { label: '~ cambiato', cls: 'text-amber-700 dark:text-amber-400' },
  removed: { label: '− da svuotare', cls: 'text-rose-700 dark:text-rose-400' },
  unchanged: { label: 'invariato', cls: 'text-slate-500 dark:text-slate-400' },
}

const tx = (n: number) => `${n} ${n === 1 ? 'transazione' : 'transazioni'}`

export function TxImportPreview({ plan }: { plan: TxImportPlan }) {
  const [showSame, setShowSame] = useState(false)
  const count = (s: TxMonthStatus) => plan.months.filter((m) => m.status === s).length
  const t = txPlanTotals(plan)
  return (
    <>
      <p className="text-sm font-medium" data-testid="tx-import-summary">
        {monthLabel(plan.from)} → {monthLabel(plan.to)}, mesi: {count('added')} nuovi, {count('changed')} cambiati,{' '}
        {count('unchanged')} invariati{count('removed') > 0 ? `, ${count('removed')} da svuotare` : ''}
      </p>
      <p className="text-sm" data-testid="tx-import-counts">
        Transazioni: {t.added} nuove, {t.changed} cambiate, {t.removed} tolte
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
        Il CSV comanda: ogni mese del link sostituisce quello salvato (le transazioni sparite vengono tolte). I mesi
        fuori da questo intervallo non cambiano.
      </p>
    </>
  )
}

function MonthRow({ m }: { m: TxMonthDiff }) {
  const s = STATUS[m.status]
  const detail = [
    m.added && `${m.added} nuove`,
    m.changed && `${m.changed} cambiate`,
    m.removed && `${m.removed} tolte`,
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <li
      className="flex min-h-10 flex-wrap items-center gap-x-3 rounded-xl border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700"
      data-testid="tx-import-row"
    >
      <span className="w-20 font-medium">{monthLabel(m.month)}</span>
      <span className={`text-xs font-semibold ${s.cls}`}>{s.label}</span>
      <span className="ml-auto text-xs tabular-nums">
        {m.status !== 'unchanged' && m.before > 0 && (
          <>
            <span className="text-slate-500 line-through dark:text-slate-400">{m.before}</span>
            {' → '}
          </>
        )}
        {tx(m.after)}
      </span>
      {detail && <span className="w-full text-xs text-slate-500 dark:text-slate-400">{detail}</span>}
    </li>
  )
}

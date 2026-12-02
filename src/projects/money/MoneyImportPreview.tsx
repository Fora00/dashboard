import { useState } from 'react'
import type { MoneyImportPlan, MonthDiff, MonthStatus } from './moneyDiff'
import { MONTHS_IT, euro, keptOf, outOf, type Totals } from './moneyStats'

// The preview of a Soldi import link (summary, range totals, the months as
// nuovo / cambiato / invariato / da svuotare), shared by /soldi/import
// (MoneyImport.tsx) and the import hub (/import). Renders only: planning and
// writing stay with the page.

const STATUS: Record<MonthStatus, { label: string; cls: string }> = {
  added: { label: '+ nuovo', cls: 'text-sky-700 dark:text-sky-400' },
  changed: { label: '~ cambiato', cls: 'text-amber-700 dark:text-amber-400' },
  removed: { label: '− da svuotare', cls: 'text-rose-700 dark:text-rose-400' },
  unchanged: { label: 'invariato', cls: 'text-slate-500 dark:text-slate-400' },
}

const monthName = (m: string) => `${MONTHS_IT[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`

export function MoneyImportPreview({ plan }: { plan: MoneyImportPlan }) {
  const [showSame, setShowSame] = useState(false)
  const count = (s: MonthStatus) => plan.months.filter((m) => m.status === s).length
  return (
    <>
      <p className="text-sm font-medium" data-testid="money-import-summary">
        {monthName(plan.from)} → {monthName(plan.to)}: {count('added')} nuovi, {count('changed')} cambiati,{' '}
        {count('unchanged')} invariati{count('removed') > 0 ? `, ${count('removed')} da svuotare` : ''}
      </p>
      <RangeTotals before={plan.before} after={plan.after} />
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
        Il CSV comanda: ogni mese del link sostituisce quello salvato (le categorie sparite vengono tolte). I mesi fuori
        da questo intervallo non cambiano.
      </p>
    </>
  )
}

function RangeTotals({ before, after }: { before: Totals; after: Totals }) {
  const rows: [string, (t: Totals) => number][] = [
    ['entrate', (t) => t.income],
    ['uscite', outOf],
    ['messo da parte', keptOf],
  ]
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
      {rows.map(([label, f]) => (
        <div key={label} className="contents">
          <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
          <dd className="tabular-nums">
            {f(before) === f(after) ? (
              euro(f(after))
            ) : (
              <>
                <span className="text-slate-500 line-through dark:text-slate-400">{euro(f(before))}</span> →{' '}
                {euro(f(after))}
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function MonthRow({ m }: { m: MonthDiff }) {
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
      data-testid="money-import-row"
    >
      <span className="w-20 font-medium">{monthName(m.month)}</span>
      <span className={`text-xs font-semibold ${s.cls}`}>{s.label}</span>
      <span className="ml-auto text-xs tabular-nums">
        {m.before && m.status !== 'unchanged' && (
          <span className="text-slate-500 line-through dark:text-slate-400">{euro(keptOf(m.before))}</span>
        )}
        {m.before && m.after && m.status !== 'unchanged' && ' → '}
        {m.after ? euro(keptOf(m.after)) : '—'}
      </span>
      {detail && <span className="w-full text-xs text-slate-500 dark:text-slate-400">categorie: {detail}</span>}
    </li>
  )
}

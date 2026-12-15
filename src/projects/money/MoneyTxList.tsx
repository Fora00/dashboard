import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type MoneyTransaction } from '../../lib/db'
import { MONTHS_IT } from './moneyPeriod'
import { euroCents } from './moneyStats'
import { categoryTx, scopeLabel, type TxScope } from './txView'

// MO20: one category's transactions in one month, opened inline under its row
// in the month view (MoneyMonth.tsx, Spese at the category level and Entrate).
// Newest first: date, title, the GreenBooks note (muted, only when there is
// one), the signed amount and the account; the header gives the count and the
// total. Reads Dexie only, so it works offline and signed out. A month with no
// transactions imported at all says how to import them.
// MO21: the same list for a whole year (the year view), scope { year }; a
// year shows the newest TX_CAP rows, then "Mostra tutte (n)" (MO22).
// TxRows is the row markup alone, also used by the recurring payments page.

/** Rows a year list (and a recurring payment's list) shows before "Mostra tutte". */
export const TX_CAP = 20

const MUTED = 'text-xs text-slate-500 dark:text-slate-400'

export function MoneyTxList({ id, scope, category }: { id: string; scope: TxScope; category: string }) {
  const key = 'month' in scope ? scope.month : String(scope.year)
  const monthTx = useLiveQuery(
    () =>
      'month' in scope
        ? db.moneyTransactions.where('month').equals(scope.month).toArray()
        : db.moneyTransactions.where('month').between(`${scope.year}-01`, `${scope.year}-12`, true, true).toArray(),
    [key],
  )
  const label = scopeLabel(scope)
  const [showAll, setShowAll] = useState(false)
  const cap = 'month' in scope ? Infinity : TX_CAP
  if (monthTx === undefined) return <div id={id} className="min-h-10" />
  if (monthTx.length === 0)
    return (
      <div
        id={id}
        className={`mx-2 mb-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60 ${MUTED}`}
        data-testid="tx-none"
      >
        Nessuna transazione importata per {label}. Sul Mac, in ~/life: _sync/greenbooks-sync.sh (oppure{' '}
        <code>npm run sync:transazioni:link -- --open</code> nel dashboard), poi Importa.
      </div>
    )
  const { list, total } = categoryTx(monthTx, category)
  return (
    <div id={id} className="mx-2 mb-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60" data-testid="tx-list">
      <div className={`flex items-baseline justify-between gap-2 ${MUTED}`} data-testid="tx-list-head">
        <span>
          {list.length} {list.length === 1 ? 'transazione' : 'transazioni'}
        </span>
        <span className="tabular-nums">totale {signedCents(total)}</span>
      </div>
      {list.length === 0 ? (
        <p className={`mt-1 ${MUTED}`}>Nessuna transazione di questa categoria in {label}.</p>
      ) : (
        <>
          <TxRows list={showAll ? list : list.slice(0, cap)} label={`Transazioni ${category}`} />
          {list.length > cap && !showAll && (
            <button
              type="button"
              className="mt-1 min-h-10 w-full rounded-lg text-sm font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
              onClick={() => setShowAll(true)}
            >
              Mostra tutte ({list.length})
            </button>
          )}
        </>
      )}
    </div>
  )
}

/** The transaction rows (newest first as given): day, title, note, signed amount, account. */
export function TxRows({
  list,
  label,
  withYear = false,
}: {
  list: readonly MoneyTransaction[]
  label: string
  /** Lists spanning years (the recurring payments) show the year too. */
  withYear?: boolean
}) {
  return (
    <ul className="mt-1 divide-y divide-slate-200 dark:divide-slate-700" aria-label={label}>
      {list.map((t) => (
        <li key={t.id} className="flex items-start gap-2 py-1.5" data-testid="tx-row">
          <span className={`${withYear ? 'w-20' : 'w-12'} shrink-0 pt-0.5 tabular-nums ${MUTED}`}>
            {dayLabel(t.date)}
            {withYear && ` ${t.date.slice(0, 4)}`}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm break-words">{t.title || '—'}</span>
            {t.note && <span className={`block break-words ${MUTED}`}>{t.note}</span>}
          </span>
          <span className="shrink-0 text-right">
            <span
              className={`block text-sm tabular-nums ${t.amount > 0 ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
            >
              {signedCents(t.amount)}
            </span>
            <span className={`block ${MUTED}`}>{t.account}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

const signedCents = (c: number) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${euroCents(Math.abs(c))}`
const dayLabel = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS_IT[Number(date.slice(5, 7)) - 1]}`

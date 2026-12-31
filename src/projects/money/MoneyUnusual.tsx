import { CategoryName } from './CategoryName'
import { dayKey } from '../../lib/dates'
import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { Button } from '../../components/Button'
import { dismissUnusual, restoreUnusual } from '../../lib/moneySync'
import { spendOf } from './findRecurring'
import { MONTHS_IT, monthLabel } from './moneyPeriod'
import { euro, euroCents } from './moneyStats'
import { QUIET_MONTHS, UNUSUAL_FACTOR, findUnusual, type Unusual } from './unusual'
import { FoldRow } from './MoneyParts'
import { useMoneyTotals, useMoneyTransactions } from './useMoneyRows'
import { MUTED } from '../../components/text'

// MO28: "Spese insolite", the month view's row for the shown month: the
// transactions far above their usual and the categories new or back after
// months (unusual.ts). "Ok, lo so" dismisses one on every device (synced
// money_unusual_dismissals); dismissed ones sit in a closed Nascoste fold with
// Ripristina. Nothing to show → no row. Local-first: Dexie only.

const dayLabel = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS_IT[Number(date.slice(5, 7)) - 1]}`

export function UnusualRow({ month }: { month: string }) {
  const tx = useMoneyTransactions()
  const totals = useMoneyTotals()
  const dismissed = useLiveQuery(() => db.moneyUnusualDismissals.toArray())
  const [today] = useState(() => dayKey(new Date()))
  const [showHidden, setShowHidden] = useState(false)
  const flags = useMemo(
    () => (tx && totals && tx.length ? findUnusual(spendOf(tx, totals, today), month) : []),
    [tx, totals, today, month],
  )
  const gone = useMemo(() => new Set((dismissed ?? []).map((d) => d.id)), [dismissed])
  const shown = flags.filter((f) => !gone.has(f.id))
  const hidden = flags.filter((f) => gone.has(f.id))
  if (flags.length === 0) return null
  return (
    <FoldRow
      title="Spese insolite"
      testId="money-unusual"
      tone={shown.length > 0 ? 'warn' : undefined}
      summary={shown.length > 0 ? `${shown.length} da vedere` : 'niente di nuovo'}
    >
      {shown.length === 0 ? (
        <p className={`mt-1 ${MUTED}`}>Niente di nuovo in {monthLabel(month)}.</p>
      ) : (
        <ul className="mt-1 divide-y divide-slate-200 dark:divide-slate-700">
          {shown.map((f) => (
            <FlagRow key={f.id} f={f} action="Ok, lo so" onAction={() => void dismissUnusual(f.id)} />
          ))}
        </ul>
      )}
      {hidden.length > 0 && (
        <div className="mt-1">
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2 text-left text-sm font-medium text-slate-500 dark:text-slate-400"
            aria-expanded={showHidden}
            onClick={() => setShowHidden((v) => !v)}
          >
            <span aria-hidden>{showHidden ? '▾' : '▸'}</span>
            Nascoste ({hidden.length})
          </button>
          {showHidden && (
            <ul className="divide-y divide-slate-200 dark:divide-slate-700">
              {hidden.map((f) => (
                <FlagRow key={f.id} f={f} action="Ripristina" onAction={() => void restoreUnusual(f.id)} />
              ))}
            </ul>
          )}
        </div>
      )}
      <p className={`mt-1 ${MUTED}`}>
        Oltre {UNUSUAL_FACTOR}× il solito (e almeno 50 € in più) per il beneficiario o la categoria nell'ultimo anno;
        categorie mai viste o ferme da {QUIET_MONTHS} mesi.
      </p>
    </FoldRow>
  )
}

function FlagRow({ f, action, onAction }: { f: Unusual; action: string; onAction: () => void }) {
  return (
    <li className="flex items-center gap-2 py-1.5" data-testid="money-unusual-row">
      <span className="min-w-0 flex-1">
        {f.kind === 'tx' ? (
          <>
            <span className="block text-sm break-words">
              {f.tx.title || '—'} · <span className="tabular-nums">{euroCents(-f.tx.amount)}</span>
            </span>
            <span className={`block ${MUTED}`}>
              {dayLabel(f.tx.date)} · <CategoryName name={f.tx.category} /> · di solito {euro(f.usual)}{' '}
              {f.basis === 'payee' ? 'da questo beneficiario' : 'in questa categoria'}
            </span>
          </>
        ) : (
          <>
            <span className="block text-sm break-words">
              <CategoryName name={f.category} /> · <span className="tabular-nums">{euro(f.total)}</span>
            </span>
            <span className={`block ${MUTED}`}>
              {f.status === 'nuova'
                ? 'categoria nuova'
                : `tornata: l'ultima volta ${f.lastSeen ? monthLabel(f.lastSeen) : ''}`}
            </span>
          </>
        )}
      </span>
      <Button variant="ghost" onClick={onAction}>
        {action}
      </Button>
    </li>
  )
}

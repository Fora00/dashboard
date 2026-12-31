import { useMemo, useState } from 'react'
import { dayKey } from '../../lib/dates'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { findRecurring, spendOf } from './findRecurring'
import { FORECAST_MONTHS, enteredLater, forecastShown, monthForecast, roughEuro } from './monthForecast'
import { MONTHS_IT, addMonths } from './moneyPeriod'
import { euro, totalsOf, type Line } from './moneyStats'
import { kindIndex } from './yearView'
import { FoldRow } from './MoneyParts'
import { useMoneyTotals, useMoneyTransactions } from './useMoneyRows'
import { MUTED } from '../../components/text'

// MO27: "A fine mese", the month view's row for the month in progress (only
// that month): spend and kept at the month's end, from monthForecast.ts. Shows
// the breakdown (spent so far, the recurring still due with their day, the
// usual rest of the remaining days) and the income it assumes. Needs the
// transactions for the recurring and the usual rest; without them it says so.
// RV12: counted from the data's date, rounded, hidden in the month's last days.
// Local-first: Dexie only.

const dayLabel = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS_IT[Number(date.slice(5, 7)) - 1]}`

export function ForecastRow({
  lines,
  month,
  asOf,
}: {
  lines: readonly Line[]
  month: string
  /** The day the data is known up to (dataDate.ts): the usual rest starts after it. */
  asOf: string
}) {
  const tx = useMoneyTransactions()
  const totals = useMoneyTotals()
  const choices = useLiveQuery(() => db.moneyRecurringChoices.toArray())
  const [today] = useState(() => dayKey(new Date()))
  const [open, setOpen] = useState(false)
  const f = useMemo(() => {
    if (!tx || !totals || !choices || tx.length === 0) return null
    const hidden = new Set(choices.filter((c) => c.choice === 'hidden').map((c) => c.id))
    const recurring = findRecurring(tx, totals, choices, today).filter((r) => !hidden.has(r.key))
    const t = totalsOf(lines.filter((l) => l.month === month))
    const pastIncome: number[] = []
    for (let k = 1; k <= FORECAST_MONTHS; k++) {
      const ls = lines.filter((l) => l.month === addMonths(month, -k))
      if (ls.length) pastIncome.push(totalsOf(ls).income)
    }
    return monthForecast({
      month,
      asOf,
      spent: t.spend + t.oneoff,
      incomeSoFar: t.income,
      pastIncome,
      spend: spendOf(tx, totals, today),
      recurring,
      kinds: kindIndex(totals),
      entered: enteredLater(tx, month, today),
    })
  }, [tx, totals, choices, lines, month, asOf, today])
  if (tx === undefined || !forecastShown(today)) return null
  if (f === null)
    return (
      <FoldRow title="A fine mese" testId="money-forecast" summary="servono le transazioni">
        <p className={MUTED}>
          Per la previsione servono le transazioni: sul Mac, in ~/life, _sync/greenbooks-sync.sh, poi Importa.
        </p>
      </FoldRow>
    )
  return (
    <FoldRow
      title="A fine mese"
      testId="money-forecast"
      tone={f.keptEnd < 0 ? 'bad' : undefined}
      summary={`≈ ${euro(roughEuro(f.keptEnd))} da parte`}
    >
      <div className="mt-1 grid grid-cols-2 gap-2">
        <div>
          <div className={MUTED}>Uscite previste</div>
          <div className="text-lg font-semibold tabular-nums" data-testid="money-forecast-spend">
            ≈ {euro(roughEuro(f.spendEnd))}
          </div>
        </div>
        <div>
          <div className={MUTED}>Messo da parte previsto</div>
          <div
            className={`text-lg font-semibold tabular-nums ${f.keptEnd < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}
            data-testid="money-forecast-kept"
          >
            ≈ {euro(roughEuro(f.keptEnd))}
          </div>
        </div>
      </div>
      <button
        type="button"
        className="mt-1 min-h-10 text-sm font-medium text-slate-600 underline underline-offset-2 dark:text-slate-300"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Nascondi il calcolo' : 'Come è calcolato'}
      </button>
      {open && (
        <dl className="mt-1 space-y-1 text-sm" data-testid="money-forecast-detail">
          <Row label="Già speso" value={f.spent} />
          <Row label="Ricorrenti ancora da pagare" value={f.dueTotal} />
          {f.due.length > 0 && (
            <ul className={`ml-3 space-y-0.5 ${MUTED}`}>
              {f.due.map((d) => (
                <li key={d.key} className="flex justify-between gap-2 tabular-nums">
                  <span className="min-w-0 break-words">
                    {d.name} · {d.next < today ? `atteso dal ${dayLabel(d.next)}` : dayLabel(d.next)}
                  </span>
                  <span>{euro(d.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          <Row
            label={`Il resto solito dei giorni ${f.day === 0 ? 'del mese' : `dopo il ${f.day}`} (mediana di ${f.restMonths} ${f.restMonths === 1 ? 'mese' : 'mesi'})`}
            value={f.usualRest}
          />
          <Row
            label={
              f.incomeUsual !== null && f.incomeUsual > f.incomeSoFar
                ? `Entrate: le solite (finora ${euro(f.incomeSoFar)})`
                : 'Entrate: quelle arrivate'
            }
            value={f.incomeEnd}
          />
          <p className={MUTED}>
            Una stima, arrotondata a 50 €. Il resto solito esclude ricorrenti e una tantum; viene dagli ultimi{' '}
            {FORECAST_MONTHS} mesi; le entrate solite sono la mediana degli stessi mesi.
          </p>
        </dl>
      )}
    </FoldRow>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="min-w-0">{label}</dt>
      <dd className="shrink-0 tabular-nums">{euro(value)}</dd>
    </div>
  )
}

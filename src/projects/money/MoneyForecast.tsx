import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { Card } from '../../components/Card'
import { dateKey, findRecurring, spendOf } from './findRecurring'
import { FORECAST_MONTHS, monthForecast } from './monthForecast'
import { MONTHS_IT, addMonths } from './moneyPeriod'
import { euro, totalsOf, type Line } from './moneyStats'
import { kindIndex } from './yearView'

// MO27: "A fine mese", the month view's card for the month in progress (only
// that month): spend and kept at the month's end, from monthForecast.ts. Shows
// the breakdown (spent so far, the recurring still due with their day, the
// usual rest of the remaining days) and the income it assumes. Needs the
// transactions for the recurring and the usual rest; without them it says so.
// Local-first: Dexie only.

const MUTED = 'text-xs text-slate-500 dark:text-slate-400'
const dayLabel = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS_IT[Number(date.slice(5, 7)) - 1]}`

export function ForecastCard({ lines, month }: { lines: readonly Line[]; month: string }) {
  const tx = useLiveQuery(() => db.moneyTransactions.toArray())
  const totals = useLiveQuery(() => db.moneyTotals.toArray())
  const choices = useLiveQuery(() => db.moneyRecurringChoices.toArray())
  const [today] = useState(() => dateKey(new Date()))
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
      today,
      spent: t.spend + t.oneoff,
      incomeSoFar: t.income,
      pastIncome,
      spend: spendOf(tx, totals, today),
      recurring,
      kinds: kindIndex(totals),
    })
  }, [tx, totals, choices, lines, month, today])
  if (tx === undefined) return null
  if (f === null)
    return (
      <Card data-testid="money-forecast">
        <h2 className="text-sm font-semibold">A fine mese</h2>
        <p className={`mt-1 ${MUTED}`}>
          Per la previsione servono le transazioni: sul Mac, in ~/life, _sync/greenbooks-sync.sh, poi Importa.
        </p>
      </Card>
    )
  return (
    <Card data-testid="money-forecast">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">A fine mese</h2>
        <span className={MUTED}>
          {f.daysLeft} {f.daysLeft === 1 ? 'giorno' : 'giorni'} alla fine
        </span>
      </div>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <div>
          <div className={MUTED}>Uscite previste</div>
          <div className="text-lg font-semibold tabular-nums" data-testid="money-forecast-spend">
            {euro(f.spendEnd)}
          </div>
        </div>
        <div>
          <div className={MUTED}>Messo da parte previsto</div>
          <div
            className={`text-lg font-semibold tabular-nums ${f.keptEnd < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}
            data-testid="money-forecast-kept"
          >
            {euro(f.keptEnd)}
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
            label={`Il resto solito dei giorni rimasti (media di ${f.restMonths} ${f.restMonths === 1 ? 'mese' : 'mesi'})`}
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
            Il resto solito esclude ricorrenti e una tantum; viene dagli ultimi {FORECAST_MONTHS} mesi; le entrate
            solite sono la mediana degli stessi mesi.
          </p>
        </dl>
      )}
    </Card>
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

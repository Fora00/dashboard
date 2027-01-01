import { CategoryName } from './CategoryName'
import { useMemo, useState, type ReactNode } from 'react'
import type { MoneyTransaction } from '../../lib/db'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { MUTED } from '../../components/text'
import { FoldRow } from './MoneyParts'
import { TxRows } from './MoneyTxList'
import { MONTHS_IT } from './moneyPeriod'
import { euro } from './moneyStats'
import { categoryChanges, dayTotals, heatScale, HEAT_LEVELS, payeeChanges } from './yearChanges'
import type { CategoryRow } from './moneyStats'

// MO24, two parts of the year (MoneyYear.tsx, MoneyCompare.tsx); pure logic in yearChanges.ts.
// YearChangesRow (a closed row of Confronta periodi): per spend category the change from the same
// span of the year before, the biggest first; tap a category → the payees
// that explain it. SpendCalendar (tab Andamento): one row per month, one cell
// per day, darker = more spend on a quantile scale; tap a day → its
// transactions. Local-first: the page passes Dexie data in.

const CHANGES_CAP = 8
const signed = (c: number) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${euro(Math.abs(c))}`
const UP = 'text-amber-700 dark:text-amber-400'
const DOWN = 'text-emerald-700 dark:text-emerald-400'
const MORE =
  'mt-1 min-h-10 w-full rounded-lg text-sm font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'

export function YearChangesRow({
  year,
  cur,
  prev,
  tx,
  note,
}: {
  year: number
  cur: readonly CategoryRow[]
  /** The same span a year before; null when it has no data. */
  prev: readonly CategoryRow[] | null
  /** Spend transactions of both spans; undefined while loading. */
  tx: { cur: MoneyTransaction[]; prev: MoneyTransaction[] } | undefined
  /** What is compared with what, in words. */
  note?: ReactNode
}) {
  const changes = useMemo(() => (prev === null ? [] : categoryChanges(cur, prev)), [cur, prev])
  const [open, setOpen] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  if (prev === null) return null
  return (
    <FoldRow
      title={`Rispetto al ${year - 1}`}
      testId="money-year-changes"
      summary={
        changes.length === 0 ? 'nessuna differenza' : `${signed(changes.reduce((a, c) => a + c.diff, 0))} di uscite`
      }
    >
      {note}
      <p className={MUTED}>Tocca una categoria per vedere i beneficiari.</p>
      {changes.length === 0 ? (
        <p className={`mt-1 ${MUTED}`}>Nessuna differenza.</p>
      ) : (
        <ul className="mt-1 divide-y divide-slate-200 dark:divide-slate-700">
          {(showAll ? changes : changes.slice(0, CHANGES_CAP)).map((c) => (
            <li key={c.category} data-testid="money-year-change">
              <button
                type="button"
                className="flex min-h-11 w-full items-start gap-2 rounded-lg px-1 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-expanded={open === c.category}
                onClick={() => setOpen((o) => (o === c.category ? null : c.category))}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm break-words">
                    <CategoryName name={c.category} />
                  </span>
                  <span className={`block tabular-nums ${MUTED}`}>
                    {euro(c.prev)} → {euro(c.cur)}
                  </span>
                </span>
                <span className={`shrink-0 text-sm tabular-nums ${c.diff > 0 ? UP : DOWN}`}>
                  {c.diff > 0 ? '▲' : '▼'} {signed(c.diff)}
                </span>
              </button>
              {open === c.category && <PayeeChanges category={c.category} year={year} tx={tx} />}
            </li>
          ))}
        </ul>
      )}
      {changes.length > CHANGES_CAP && !showAll && (
        <button type="button" className={MORE} onClick={() => setShowAll(true)}>
          Mostra tutte ({changes.length})
        </button>
      )}
    </FoldRow>
  )
}

function PayeeChanges({
  category,
  year,
  tx,
}: {
  category: string
  year: number
  tx: { cur: MoneyTransaction[]; prev: MoneyTransaction[] } | undefined
}) {
  const list = useMemo(() => (tx ? payeeChanges(tx.cur, tx.prev, category) : []), [tx, category])
  if (tx === undefined) return null
  const box = 'mx-1 mb-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60'
  if (tx.prev.length === 0)
    return (
      <p className={`${box} ${MUTED}`}>
        Nessuna transazione importata per il {year - 1}: non si vede chi spiega la differenza.
      </p>
    )
  if (list.length === 0) return <p className={`${box} ${MUTED}`}>Nessun beneficiario cambiato.</p>
  return (
    <ul className={`${box} space-y-1`} data-testid="money-year-change-payees">
      {list.slice(0, CHANGES_CAP).map((p) => (
        <li key={p.key} className="flex items-baseline gap-2 text-sm">
          <span className="min-w-0 flex-1 break-words">
            {p.name}
            {p.prev === 0 && <span className={MUTED}> · nuovo</span>}
            {p.cur === 0 && <span className={MUTED}> · non più</span>}
          </span>
          <span className={`shrink-0 tabular-nums ${MUTED}`}>
            {euro(p.prev)} → {euro(p.cur)}
          </span>
          <span className={`w-20 shrink-0 text-right tabular-nums ${p.diff > 0 ? UP : DOWN}`}>{signed(p.diff)}</span>
        </li>
      ))}
    </ul>
  )
}

// One class per level 0..HEAT_LEVELS: darker = more on light, lighter = more on dark. Level 1 stands well apart
// from a day without spend (U2-6).
const HEAT = [
  'bg-slate-100 dark:bg-slate-800',
  'bg-sky-300 dark:bg-sky-700',
  'bg-sky-500 dark:bg-sky-500',
  'bg-sky-700 dark:bg-sky-300',
  'bg-sky-950 dark:bg-sky-100',
]

export function SpendCalendar({
  year,
  spend,
  today,
}: {
  year: number
  spend: readonly MoneyTransaction[]
  today: string
}) {
  const days = useMemo(() => dayTotals(spend), [spend])
  const scale = useMemo(() => heatScale([...days.values()]), [days])
  const [picked, setPicked] = useState<string | null>(null)
  const pickedTx = useMemo(
    () => (picked ? spend.filter((t) => t.date === picked).sort((a, b) => a.amount - b.amount) : []),
    [spend, picked],
  )
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <Card data-testid="money-year-calendar">
      <h2 className="text-sm font-semibold">Spesa giorno per giorno, {year}</h2>
      <div className="mt-2 space-y-0.5" role="group" aria-label={`Calendario delle spese ${year}`}>
        {MONTHS_IT.map((name, mi) => {
          const len = new Date(year, mi + 1, 0).getDate()
          return (
            <div key={name} className="flex items-center gap-1">
              <span className={`w-7 shrink-0 ${MUTED}`}>{name}</span>
              <div className="grid flex-1 gap-px" style={{ gridTemplateColumns: 'repeat(31, minmax(0, 1fr))' }}>
                {Array.from({ length: len }, (_, di) => {
                  const date = `${year}-${pad(mi + 1)}-${pad(di + 1)}`
                  if (date > today) return <span key={date} className="aspect-square" />
                  const v = days.get(date) ?? 0
                  return (
                    <button
                      key={date}
                      type="button"
                      className={`aspect-square rounded-[2px] focus-visible:relative focus-visible:z-10 ${FOCUS_RING} ${HEAT[scale.level(v)]} ${picked === date ? 'ring-2 ring-slate-900 dark:ring-slate-100' : ''}`}
                      aria-label={`${di + 1} ${name}: ${v ? euro(v) : 'nessuna spesa'}`}
                      aria-pressed={picked === date}
                      title={`${di + 1} ${name}: ${euro(v)}`}
                      onClick={() => setPicked((p) => (p === date ? null : date))}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className={`mt-2 flex flex-wrap items-center gap-1 ${MUTED}`}>
        <span>meno</span>
        {Array.from({ length: HEAT_LEVELS + 1 }, (_, l) => (
          <span key={l} className={`size-3 rounded-[2px] ${HEAT[l]}`} />
        ))}
        <span>più</span>
        {scale.bounds.length > 0 && (
          <span className="ml-2">(scala a quarti: {scale.bounds.map((b) => euro(b)).join(' · ')})</span>
        )}
      </div>
      {picked && (
        <div
          className="mt-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60"
          data-testid="money-year-calendar-day"
        >
          <p className={MUTED}>
            {Number(picked.slice(8, 10))} {MONTHS_IT[Number(picked.slice(5, 7)) - 1]}: {euro(days.get(picked) ?? 0)}
          </p>
          {pickedTx.length > 0 && <TxRows list={pickedTx} label={`Spese del ${picked}`} />}
        </div>
      )}
      <p className={`mt-2 ${MUTED}`}>
        Colori per quarti dei giorni con spese: i giorni enormi (affitto, viaggi) hanno il colore più forte senza
        schiacciare gli altri. Senza debiti e Gestione.
      </p>
    </Card>
  )
}

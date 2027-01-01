import { FROM_MAC } from './fromMac'
import { CategoryName } from './CategoryName'
import { dayKey } from '../../lib/dates'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type MoneyRecurringChoice, type MoneyTotal, type MoneyTransaction } from '../../lib/db'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { PageHeader } from '../../components/PageHeader'
import { SectionTitle } from '../../components/SectionTitle'
import { Stat } from '../../components/Stat'
import { clearRecurringChoice, setRecurringChoice, sync } from '../../lib/moneySync'
import { TX_CAP, TxRows } from './MoneyTxList'
import { MONTHS_IT, monthLabel } from './moneyPeriod'
import { useMoneyTotals, useMoneyTransactions } from './useMoneyRows'
import { euro, euroCents } from './moneyStats'
import { findRecurring } from './findRecurring'
import { CADENCE_LABEL, recurringSections, type PriceChange, type RecurringRow } from './recurring'
import { MUTED } from '../../components/text'

// Soldi recurring payments (/soldi/ricorrenti, MO22): subscriptions and other
// payments that come back, found in the imported transactions by
// recurring.ts every time the page opens (nothing stored but the owner's
// choices). On top the cost per year of the active and new ones; then Attivi,
// Nuovi, Spariti; hidden ones ("Non è ricorrente") in a collapsed Nascosti
// section where they can be restored. Tap a row: its price history, the
// Conferma / Non è ricorrente buttons and its transactions. Local-first: reads
// Dexie only, works offline and signed out; the choices sync when signed in.
// MO30: Spariti last paid more than a year ago sit in a collapsed "vecchi"
// fold; an open row shows its newest TX_CAP payments, then Mostra tutte;
// ?categoria=<name> (linked from the MO14 category page) shows one category.

export function MoneyRecurring() {
  const tx = useMoneyTransactions()
  const lines = useMoneyTotals()
  const choices = useLiveQuery(() => db.moneyRecurringChoices.toArray())
  return (
    <div>
      <PageHeader
        sync={sync}
        emoji="🔁"
        title="Ricorrenti"
        subtitle="Abbonamenti e pagamenti che tornano, trovati nelle transazioni."
        back={{ to: '/soldi', label: 'Soldi' }}
      />
      <div className="mt-6">
        {tx === undefined || lines === undefined || choices === undefined ? null : tx.length === 0 ? (
          <EmptyState emoji="🔁" title="Ancora nessuna transazione" hint={FROM_MAC} />
        ) : (
          <RecurringBody tx={tx} lines={lines} choices={choices} />
        )}
      </div>
    </div>
  )
}

function RecurringBody({
  tx,
  lines,
  choices,
}: {
  tx: MoneyTransaction[]
  lines: MoneyTotal[]
  choices: MoneyRecurringChoice[]
}) {
  const [today] = useState(() => dayKey(new Date()))
  const [open, setOpen] = useState<string | null>(null)
  const [showHidden, setShowHidden] = useState(false)
  const [showOld, setShowOld] = useState(false)
  const [params, setParams] = useSearchParams()
  const category = params.get('categoria')
  const all = useMemo(() => findRecurring(tx, lines, choices, today), [tx, lines, choices, today])
  const items = useMemo(() => (category ? all.filter((r) => r.category === category) : all), [all, category])
  const s = useMemo(() => recurringSections(items, choices, today), [items, choices, today])
  const toggle = (key: string) => setOpen((o) => (o === key ? null : key))
  const row = (r: RecurringRow) => (
    <RecurringItem key={r.key} r={r} today={today} open={open === r.key} onToggle={() => toggle(r.key)} />
  )

  const filter = category && (
    <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" data-testid="recurring-filter">
      <span>
        Categoria{' '}
        <strong>
          <CategoryName name={category} />
        </strong>
      </span>
      <button
        type="button"
        className="min-h-10 rounded-lg px-2 font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        onClick={() => setParams({}, { replace: true })}
      >
        Tutte le categorie
      </button>
    </div>
  )
  if (items.length === 0)
    return category ? (
      <>
        {filter}
        <EmptyState emoji="🔁" title="Nessun pagamento ricorrente in questa categoria" />
      </>
    ) : (
      <EmptyState
        emoji="🔁"
        title="Nessun pagamento ricorrente trovato"
        hint="Serve lo stesso titolo in almeno 4 mesi (o nello stesso mese di 2 anni), con importi simili."
      />
    )
  // The big ones to expect: a yearly payment is easy to forget.
  const yearly = [...s.active, ...s.fresh]
    .filter((r) => r.cadence === 'yearly')
    .sort((a, b) => a.next.localeCompare(b.next))
  const live = s.active.length + s.fresh.length
  return (
    <div className="space-y-6">
      {filter}
      <div className="grid grid-cols-2 gap-2" data-testid="recurring-total">
        <Stat label="all'anno" value={euro(s.perYear)} sub={`${live} ${live === 1 ? 'ricorrente' : 'ricorrenti'}`} />
        <Stat label="al mese, in media" value={euro(Math.round(s.perYear / 12))} />
      </div>
      {yearly.length > 0 && (
        <section aria-label="Pagamenti annuali in arrivo" data-testid="recurring-yearly">
          <SectionTitle>Annuali in arrivo</SectionTitle>
          <Card className="divide-y divide-slate-200 !py-1 dark:divide-slate-700">
            {yearly.map((r) => (
              <div key={r.key} className="flex min-h-10 items-center gap-3 text-sm">
                <span className="min-w-0 flex-1 break-words">{r.name}</span>
                <span className={MUTED}>{dayLabel(r.next, today)}</span>
                <span className="shrink-0 tabular-nums">{euro(r.amount)}</span>
              </div>
            ))}
          </Card>
        </section>
      )}
      <Section title="Attivi" testId="recurring-active" rows={s.active} render={row} />
      <Section
        title="Nuovi"
        hint="visti per la prima volta negli ultimi 3 mesi"
        testId="recurring-new"
        rows={s.fresh}
        render={row}
      />
      <Section
        title="Spariti"
        hint="il pagamento atteso non è arrivato"
        testId="recurring-gone"
        rows={s.gone}
        render={row}
      />
      <Fold
        title="Spariti da più di un anno"
        testId="recurring-old"
        rows={s.oldGone}
        open={showOld}
        onToggle={() => setShowOld((v) => !v)}
        render={row}
      />
      <Fold
        title="Nascosti"
        testId="recurring-hidden"
        rows={s.hidden}
        open={showHidden}
        onToggle={() => setShowHidden((v) => !v)}
        render={row}
      />
      <p className={MUTED}>
        Trovati dallo stesso titolo (maiuscole, accenti e numeri finali ignorati) con importi simili e una cadenza
        regolare. Costo all'anno = importo tipico × pagamenti in un anno; i nascosti e gli spariti non contano.
      </p>
    </div>
  )
}

function Section({
  title,
  hint,
  testId,
  rows,
  render,
}: {
  title: string
  hint?: string
  testId: string
  rows: RecurringRow[]
  render: (r: RecurringRow) => ReactNode
}) {
  if (rows.length === 0) return null
  return (
    <section data-testid={testId}>
      <SectionTitle>
        {title} ({rows.length}){hint && <span className="font-normal"> · {hint}</span>}
      </SectionTitle>
      <Card className="divide-y divide-slate-200 p-0 dark:divide-slate-700">{rows.map(render)}</Card>
    </section>
  )
}

/** A collapsed section, closed by default: Spariti da più di un anno, Nascosti. */
function Fold({
  title,
  testId,
  rows,
  open,
  onToggle,
  render,
}: {
  title: string
  testId: string
  rows: RecurringRow[]
  open: boolean
  onToggle: () => void
  render: (r: RecurringRow) => ReactNode
}) {
  if (rows.length === 0) return null
  return (
    <section data-testid={testId}>
      <button
        type="button"
        className="flex min-h-10 w-full items-center gap-2 text-left text-sm font-medium text-slate-500 dark:text-slate-400"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span aria-hidden>{open ? '▾' : '▸'}</span>
        {title} ({rows.length})
      </button>
      {open && <Card className="divide-y divide-slate-200 p-0 dark:divide-slate-700">{rows.map(render)}</Card>}
    </section>
  )
}

const dayLabel = (date: string, today: string) =>
  `${Number(date.slice(8, 10))} ${MONTHS_IT[Number(date.slice(5, 7)) - 1]}${date.slice(0, 4) === today.slice(0, 4) ? '' : ` ${date.slice(0, 4)}`}`
const changeLabel = (c: PriceChange) =>
  `${c.to > c.from ? '+' : '−'}${euroCents(Math.abs(c.to - c.from))} da ${monthLabel(c.date.slice(0, 7))}`

function RecurringItem({
  r,
  today,
  open,
  onToggle,
}: {
  r: RecurringRow
  today: string
  open: boolean
  onToggle: () => void
}) {
  const [showAll, setShowAll] = useState(false)
  const change = r.changes[r.changes.length - 1]
  const panel = `recurring-${r.key.replace(/[^a-z0-9]+/g, '-')}`
  const when =
    r.status === 'sparito'
      ? `atteso ${dayLabel(r.next, today)}, non arrivato`
      : `${r.next < today ? 'atteso' : 'prossimo'} ${dayLabel(r.next, today)}`
  return (
    <div data-testid="recurring-row" data-key={r.key}>
      <button
        type="button"
        className="flex min-h-12 w-full items-start gap-3 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
        aria-expanded={open}
        aria-controls={panel}
        onClick={onToggle}
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-medium break-words">{r.name}</span>
            {r.confirmed && (
              <span className="text-emerald-600 dark:text-emerald-400" aria-label="confermato" title="Confermato">
                ✓
              </span>
            )}
            {change && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${change.to > change.from ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'}`}
                data-testid="recurring-change"
              >
                {changeLabel(change)}
              </span>
            )}
          </span>
          <span className={`block ${MUTED}`}>
            <CategoryName name={r.category} /> · {CADENCE_LABEL[r.cadence]} ·{' '}
            <span data-testid="recurring-next">{when}</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm tabular-nums">{euroCents(r.amount)}</span>
          <span className={`block tabular-nums ${MUTED}`} data-testid="recurring-year">
            {euro(r.perYear)}/anno
          </span>
        </span>
      </button>
      {open && (
        <div id={panel} className="mx-2 mb-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
          <ChoiceButtons r={r} onMoved={onToggle} />
          {r.changes.length > 0 && (
            <div className="mt-2" data-testid="recurring-history">
              <h3 className={`${MUTED} font-medium`}>Prezzo</h3>
              <ul className="mt-1 space-y-0.5 text-sm">
                {r.changes.map((c) => (
                  <li key={c.date} className="tabular-nums">
                    {monthLabel(c.date.slice(0, 7))}: {euroCents(c.from)} → {euroCents(c.to)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className={`mt-2 flex items-baseline justify-between gap-2 ${MUTED}`}>
            <span>
              {r.tx.length} {r.tx.length === 1 ? 'pagamento' : 'pagamenti'} dal {dayLabel(r.first, '')}
            </span>
          </div>
          <TxRows list={showAll ? r.tx : r.tx.slice(0, TX_CAP)} label={`Pagamenti ${r.name}`} withYear />
          {r.tx.length > TX_CAP && !showAll && (
            <button
              type="button"
              className="mt-1 min-h-10 w-full rounded-lg text-sm font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
              onClick={() => setShowAll(true)}
            >
              Mostra tutti ({r.tx.length})
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Conferma / Non è ricorrente, or Ripristina on a hidden one. Hiding or restoring moves the row: it closes. */
function ChoiceButtons({ r, onMoved }: { r: RecurringRow; onMoved: () => void }) {
  if (r.hidden)
    return (
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          onClick={() => {
            onMoved()
            void clearRecurringChoice(r.key)
          }}
        >
          Ripristina
        </Button>
      </div>
    )
  return (
    <div className="flex flex-wrap gap-2">
      {r.confirmed ? (
        <Button variant="ghost" onClick={() => void clearRecurringChoice(r.key)}>
          Togli conferma
        </Button>
      ) : (
        <Button onClick={() => void setRecurringChoice(r.key, 'confirmed')}>Conferma</Button>
      )}
      <Button
        variant="ghost"
        onClick={() => {
          onMoved()
          void setRecurringChoice(r.key, 'hidden')
        }}
      >
        Non è ricorrente
      </Button>
    </div>
  )
}

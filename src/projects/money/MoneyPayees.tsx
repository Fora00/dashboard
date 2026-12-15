import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type MoneyTotal, type MoneyTransaction } from '../../lib/db'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { PageHeader } from '../../components/PageHeader'
import { SELECT } from '../../components/field'
import { PALETTE } from './MoneyMonth'
import { TX_CAP, TxRows } from './MoneyTxList'
import { dateKey, spendOf } from './findRecurring'
import { MONTHS_IT } from './moneyPeriod'
import { euro } from './moneyStats'
import { payeeBuckets, payeeRows, payeeYears, type Payee, type PayeeScope } from './payees'

// Soldi by payee (/soldi/beneficiari, MO23): the spend transactions grouped by
// their normalized title (payees.ts), for one year (?anno=YYYY, default the
// newest) or all years (?anno=tutti). Each row: name, main category, number of
// payments, total; tap → a small bar chart per month (or per year) and its
// transactions, newest TX_CAP then Mostra tutti. The list shows the biggest
// LIST_CAP payees, then Mostra tutti. Local-first: Dexie only.

const LIST_CAP = 30
const MUTED = 'text-xs text-slate-500 dark:text-slate-400'
const MORE =
  'mt-1 min-h-10 w-full rounded-lg text-sm font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'

export function MoneyPayees() {
  const tx = useLiveQuery(() => db.moneyTransactions.toArray())
  const lines = useLiveQuery(() => db.moneyTotals.toArray())
  return (
    <div>
      <PageHeader
        emoji="🏪"
        title="Beneficiari"
        subtitle="A chi vanno i soldi: le spese raggruppate per titolo."
        back={{ to: '/soldi', label: 'Soldi' }}
      />
      <div className="mt-6">
        {tx === undefined || lines === undefined ? null : tx.length === 0 ? (
          <>
            <EmptyState
              emoji="🏪"
              title="Ancora nessuna transazione"
              hint="Sul Mac, in ~/life, _sync/greenbooks-sync.sh (oppure npm run sync:transazioni:link -- --open nel dashboard), poi Importa."
            />
            <Link
              to="/soldi/transazioni/import"
              className="mt-3 inline-flex min-h-10 items-center text-sm font-medium underline underline-offset-2"
            >
              Importa transazioni →
            </Link>
          </>
        ) : (
          <PayeesBody tx={tx} lines={lines} />
        )}
      </div>
    </div>
  )
}

function PayeesBody({ tx, lines }: { tx: MoneyTransaction[]; lines: MoneyTotal[] }) {
  const [today] = useState(() => dateKey(new Date()))
  const spend = useMemo(() => spendOf(tx, lines, today), [tx, lines, today])
  const years = useMemo(() => payeeYears(spend), [spend])
  const [params, setParams] = useSearchParams()
  const asked = params.get('anno')
  const scope: PayeeScope =
    asked === 'tutti' ? 'all' : { year: years.includes(Number(asked)) ? Number(asked) : (years[0] ?? 0) }
  const scopeId = scope === 'all' ? 'tutti' : String(scope.year)
  const rows = useMemo(() => payeeRows(spend, scope), [spend, scopeId]) // eslint-disable-line react-hooks/exhaustive-deps
  const buckets = useMemo(() => payeeBuckets(spend, scope), [spend, scopeId]) // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const total = rows.reduce((s, r) => s + r.total, 0)
  return (
    <div className={`space-y-4 ${PALETTE}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className={MUTED}>
          <label htmlFor="money-payee-year">Anno</label>
          <select
            id="money-payee-year"
            className={`${SELECT} mt-1 block w-40`}
            value={scopeId}
            onChange={(e) => {
              setOpen(null)
              setShowAll(false)
              setParams({ anno: e.target.value }, { replace: true })
            }}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
            <option value="tutti">Tutti gli anni</option>
          </select>
        </div>
        <p className="text-sm" data-testid="payee-summary">
          {rows.length} {rows.length === 1 ? 'beneficiario' : 'beneficiari'} · {euro(total)}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className={MUTED}>Nessuna spesa in questo periodo.</p>
      ) : (
        <Card className="divide-y divide-slate-200 p-0 dark:divide-slate-700" data-testid="payee-list">
          {(showAll ? rows : rows.slice(0, LIST_CAP)).map((p) => (
            <PayeeRow
              key={p.key}
              p={p}
              buckets={buckets}
              withYear={scope === 'all'}
              open={open === p.key}
              onToggle={() => setOpen((o) => (o === p.key ? null : p.key))}
            />
          ))}
          {rows.length > LIST_CAP && !showAll && (
            <div className="px-2 pb-1">
              <button type="button" className={MORE} onClick={() => setShowAll(true)}>
                Mostra tutti ({rows.length})
              </button>
            </div>
          )}
        </Card>
      )}
      <p className={MUTED}>
        Stesso titolo = stesso beneficiario (maiuscole, accenti e numeri finali ignorati). Solo uscite: niente Gestione,
        debiti né rimborsi.
      </p>
    </div>
  )
}

function PayeeRow({
  p,
  buckets,
  withYear,
  open,
  onToggle,
}: {
  p: Payee
  buckets: string[]
  withYear: boolean
  open: boolean
  onToggle: () => void
}) {
  const [showAll, setShowAll] = useState(false)
  const panel = `payee-${p.key.replace(/[^a-z0-9]+/g, '-') || 'senza-titolo'}`
  return (
    <div data-testid="payee-row">
      <button
        type="button"
        className="flex min-h-12 w-full items-start gap-3 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
        aria-expanded={open}
        aria-controls={panel}
        onClick={onToggle}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{p.name}</span>
          <span className={`block ${MUTED}`}>
            {p.categories[0]}
            {p.categories.length > 1 && ` +${p.categories.length - 1}`} · {p.count}{' '}
            {p.count === 1 ? 'pagamento' : 'pagamenti'}
          </span>
        </span>
        <span className="shrink-0 text-sm tabular-nums" data-testid="payee-total">
          {euro(p.total)}
        </span>
      </button>
      {open && (
        <div id={panel} className="mx-2 mb-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
          <MiniBars series={p.series} buckets={buckets} name={p.name} />
          <TxRows list={showAll ? p.tx : p.tx.slice(0, TX_CAP)} label={`Pagamenti ${p.name}`} withYear={withYear} />
          {p.tx.length > TX_CAP && !showAll && (
            <button type="button" className={MORE} onClick={() => setShowAll(true)}>
              Mostra tutti ({p.tx.length})
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** A small bar per month (or per year): the trend of one payee over the period. */
function MiniBars({ series, buckets, name }: { series: number[]; buckets: string[]; name: string }) {
  const max = Math.max(1, ...series)
  const label = (b: string) => (b.length === 4 ? b : MONTHS_IT[Number(b.slice(5, 7)) - 1]!)
  return (
    <div
      className="flex items-end gap-1 pt-1"
      role="img"
      aria-label={`${name}, andamento: ${buckets.map((b, i) => `${label(b)} ${euro(series[i]!)}`).join(', ')}`}
      data-testid="payee-bars"
    >
      {buckets.map((b, i) => (
        <div key={b} className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
          <div className="flex h-12 w-full items-end">
            <div
              className="w-full rounded-sm"
              style={{ height: `${(series[i]! / max) * 100}%`, background: 'var(--s1)', minHeight: series[i] ? 2 : 0 }}
            />
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">{label(b).slice(0, 3)}</span>
        </div>
      ))}
    </div>
  )
}

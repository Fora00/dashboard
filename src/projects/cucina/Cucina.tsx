import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { foodBySeasonalName } from './foods'
import {
  endingNow,
  inSeason,
  MONTH_NAMES,
  MONTH_SHORT,
  PRODUCTS,
  startingNext,
  wrapMonth,
  type Kind,
  type Product,
} from './seasonal'

// Cucina (CU1): what is in season in Trentino, read-only. Three views: Questo mese,
// Calendario (product x 12 months), Inizia / finisce. Local-only, no Dexie, no sync:
// the data is the typed file seasonal.ts. Public (no login).

type View = 'mese' | 'calendario' | 'cambi'

const MUTED = 'text-xs text-slate-500 dark:text-slate-400'
const KINDS: { kind: Kind; title: string }[] = [
  { kind: 'frutta', title: 'Frutta' },
  { kind: 'verdura', title: 'Verdura' },
]

function Mark({ p }: { p: Product }) {
  return p.trentino ? (
    <span title="Del Trentino" aria-label="del Trentino" className="mr-1">
      🏔️
    </span>
  ) : null
}

function ProductRow({ p }: { p: Product }) {
  const food = foodBySeasonalName(p.name)
  return (
    <li className="flex min-h-10 items-baseline gap-1 py-1.5 text-sm" data-testid="product">
      <Mark p={p} />
      {food ? (
        <Link
          to={`/cucina/glossario/${food.id}`}
          className={`font-medium underline-offset-2 hover:underline ${FOCUS_RING}`}
        >
          {p.name}
        </Link>
      ) : (
        <span className="font-medium">{p.name}</span>
      )}
      {p.note && <span className={MUTED}>· {p.note}</span>}
    </li>
  )
}

function Groups({ products, empty }: { products: readonly Product[]; empty: string }) {
  if (products.length === 0) return <p className={MUTED}>{empty}</p>
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {KINDS.map(({ kind, title }) => {
        const list = products.filter((p) => p.kind === kind)
        return (
          <Card key={kind}>
            <h3 className="mb-1 text-sm font-semibold">
              {title} <span className={MUTED}>({list.length})</span>
            </h3>
            {list.length === 0 ? (
              <p className={MUTED}>Niente.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {list.map((p) => (
                  <ProductRow key={p.name} p={p} />
                ))}
              </ul>
            )}
          </Card>
        )
      })}
    </div>
  )
}

function Calendar({ products, month }: { products: readonly Product[]; month: number }) {
  return (
    <Card className="overflow-x-auto p-2" data-testid="cucina-calendar">
      <table className="w-full min-w-[34rem] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 bg-white px-2 py-1 text-left dark:bg-slate-900">
              <span className="sr-only">Prodotto</span>
            </th>
            {MONTH_SHORT.map((l, i) => (
              <th
                key={i}
                scope="col"
                aria-label={MONTH_NAMES[i]}
                aria-current={i + 1 === month ? 'date' : undefined}
                className={`w-7 px-0.5 py-1 text-center text-xs font-semibold ${
                  i + 1 === month ? 'rounded-t-md bg-emerald-100 dark:bg-emerald-900/40' : ''
                }`}
              >
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {KINDS.map(({ kind, title }) => (
            <CalendarGroup key={kind} title={title} list={products.filter((p) => p.kind === kind)} month={month} />
          ))}
        </tbody>
      </table>
    </Card>
  )
}

function CalendarGroup({ title, list, month }: { title: string; list: Product[]; month: number }) {
  return (
    <>
      <tr>
        <th
          colSpan={13}
          scope="colgroup"
          className="bg-slate-50 px-2 py-1 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-slate-800/60 dark:text-slate-400"
        >
          {title}
        </th>
      </tr>
      {list.map((p) => (
        <tr key={p.name} data-testid="calendar-row">
          <th
            scope="row"
            className="sticky left-0 bg-white px-2 py-1 text-left font-normal whitespace-nowrap dark:bg-slate-900"
          >
            <Mark p={p} />
            {p.name}
          </th>
          {MONTH_NAMES.map((name, i) => {
            const on = p.months.includes(i + 1)
            return (
              <td
                key={i}
                data-on={on ? '1' : '0'}
                aria-label={`${name}: ${on ? 'di stagione' : 'fuori stagione'}`}
                className={`h-8 border-t border-slate-100 p-0.5 dark:border-slate-800 ${
                  i + 1 === month ? 'bg-emerald-50 dark:bg-emerald-900/20' : ''
                }`}
              >
                {on && <div className="h-full min-h-5 rounded bg-emerald-500 dark:bg-emerald-600" />}
              </td>
            )
          })}
        </tr>
      ))}
    </>
  )
}

export function Cucina() {
  const [now] = useState(() => new Date().getMonth() + 1)
  const [view, setView] = useState<View>('mese')
  const [month, setMonth] = useState(now)
  const [onlyLocal, setOnlyLocal] = useState(false)

  const pool = onlyLocal ? PRODUCTS.filter((p) => p.trentino) : PRODUCTS
  const next = wrapMonth(month + 1)

  return (
    <div>
      <PageHeader emoji="🍳" title="Cucina" subtitle="Frutta e verdura di stagione in Trentino" />
      <Link
        to="/cucina/glossario"
        className={`mb-3 flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`}
      >
        📖 Glossario degli alimenti
      </Link>
      <Link
        to="/cucina/tecniche"
        className={`mb-3 flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`}
      >
        🔪 Tecniche: tagli, cotture, basi
      </Link>
      <SegmentedTabs
        label="Vista"
        value={view}
        onChange={setView}
        options={[
          { id: 'mese', label: 'Questo mese' },
          { id: 'calendario', label: 'Calendario' },
          { id: 'cambi', label: 'Inizia / finisce' },
        ]}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {view === 'calendario' ? (
          <span className={MUTED}>Mese in corso: {MONTH_NAMES[now - 1]}</span>
        ) : (
          <nav
            aria-label="Mese mostrato"
            className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-800/50"
          >
            <button
              type="button"
              aria-label="Mese precedente"
              onClick={() => setMonth(wrapMonth(month - 1))}
              className={`min-h-10 min-w-10 rounded-lg text-lg hover:bg-slate-100 dark:hover:bg-slate-700 ${FOCUS_RING}`}
            >
              ‹
            </button>
            <span className="min-w-28 text-center text-sm font-medium capitalize" data-testid="cucina-month">
              {MONTH_NAMES[month - 1]}
            </span>
            <button
              type="button"
              aria-label="Mese successivo"
              onClick={() => setMonth(wrapMonth(month + 1))}
              className={`min-h-10 min-w-10 rounded-lg text-lg hover:bg-slate-100 dark:hover:bg-slate-700 ${FOCUS_RING}`}
            >
              ›
            </button>
          </nav>
        )}
        <button
          type="button"
          aria-pressed={onlyLocal}
          onClick={() => setOnlyLocal(!onlyLocal)}
          className={`min-h-10 rounded-lg border px-3 text-sm font-medium ${FOCUS_RING} ${
            onlyLocal
              ? 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100'
              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200'
          }`}
        >
          🏔️ Solo Trentino
        </button>
      </div>

      <div className="mt-4 space-y-4">
        {view === 'mese' && <Groups products={inSeason(month, pool)} empty="Niente di stagione." />}
        {view === 'calendario' && <Calendar products={pool} month={now} />}
        {view === 'cambi' && (
          <>
            <section aria-label="Inizia">
              <h2 className="mb-2 text-sm font-semibold">Inizia a {MONTH_NAMES[next - 1]}</h2>
              <div data-testid="cucina-starting">
                <Groups products={startingNext(month, pool)} empty="Niente di nuovo il mese prossimo." />
              </div>
            </section>
            <section aria-label="Finisce">
              <h2 className="mb-2 text-sm font-semibold">Ultimo mese: {MONTH_NAMES[month - 1]}</h2>
              <div data-testid="cucina-ending">
                <Groups products={endingNow(month, pool)} empty="Niente finisce questo mese." />
              </div>
            </section>
          </>
        )}
      </div>
      <p className={`${MUTED} mt-6`}>
        🏔️ = tipico o coltivato in Trentino. Stagioni per il clima di montagna (campo aperto, senza serre).
      </p>
    </div>
  )
}

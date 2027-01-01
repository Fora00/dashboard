import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useListParams, useSearchText } from '../../lib/listState'
import { useToday } from '../../lib/useToday'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { PageHeader } from '../../components/PageHeader'
import { SectionTitle } from '../../components/SectionTitle'
import { INPUT } from '../../components/field'
import { TX_CAP, TxRows } from './MoneyTxList'
import { euroCents } from './moneyStats'
import { MIN_QUERY, latestTx, searchTx } from './txSearch'
import { useMoneyTransactions } from './useMoneyRows'
import { MUTED } from '../../components/text'

// Soldi search (/soldi/cerca, MO26): one field over all the imported
// transactions (title, note, category, account; accents and case ignored;
// every word must match), money in and out. The count, the signed total, the
// total per year, then the rows (newest TX_CAP, then Mostra tutte). The query
// is in the URL (?q=). RV13: amounts and dates too; with an empty field the last TX_CAP transactions. Local-first: Dexie only.

const signed = (c: number) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${euroCents(Math.abs(c))}`

export function MoneySearch() {
  const tx = useMoneyTransactions()
  const [params, change] = useListParams()
  const [q, setQ] = useSearchText(params.get('q') ?? '')
  const today = useToday()
  const result = useMemo(() => (tx ? searchTx(tx, q) : null), [tx, q])
  const latest = useMemo(() => (tx ? latestTx(tx, today, TX_CAP) : []), [tx, today])
  const [showAll, setShowAll] = useState(false)
  return (
    <div>
      <PageHeader
        emoji="🔎"
        title="Cerca"
        subtitle="Nelle transazioni di tutti gli anni: titolo, nota, categoria, conto, importo, data."
        back={{ to: '/soldi', label: 'Soldi' }}
      />
      {tx !== undefined && tx.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            emoji="🔎"
            title="Ancora nessuna transazione"
            hint="Sul Mac, in ~/life, _sync/greenbooks-sync.sh (oppure npm run sync:transazioni:link -- --open nel dashboard), poi Importa."
          />
          <Link
            to="/soldi/transazioni/import"
            className="mt-3 inline-flex min-h-10 items-center text-sm font-medium underline underline-offset-2"
          >
            Importa transazioni →
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <input
            type="search"
            className={`${INPUT} w-full`}
            placeholder="Es. un negozio, 45,50, 12/3, marzo 2026"
            aria-label="Cerca nelle transazioni"
            enterKeyHint="search"
            value={q}
            onChange={(e) => {
              setShowAll(false)
              setQ(e.target.value)
              change({ q: e.target.value })
            }}
          />
          {result === null ? (
            <>
              <p className={MUTED}>Scrivi almeno {MIN_QUERY} caratteri. Ogni parola deve comparire.</p>
              {latest.length > 0 && (
                <section aria-label="Ultime transazioni">
                  <SectionTitle>Ultime transazioni</SectionTitle>
                  <Card className="px-3 py-1" data-testid="search-latest">
                    <TxRows list={latest} label="Ultime transazioni" withYear />
                  </Card>
                </section>
              )}
            </>
          ) : result.list.length === 0 ? (
            <p className="text-sm" data-testid="search-none">
              Nessuna transazione trovata.
            </p>
          ) : (
            <>
              <Card data-testid="search-summary">
                <p className="text-sm">
                  {result.list.length} {result.list.length === 1 ? 'transazione' : 'transazioni'} · totale{' '}
                  <span className="font-semibold tabular-nums">{signed(result.total)}</span>
                </p>
                {result.years.length > 1 && (
                  <ul className="mt-1 space-y-0.5" data-testid="search-years">
                    {result.years.map((y) => (
                      <li key={y.year} className={`flex justify-between tabular-nums ${MUTED}`}>
                        <span>
                          {y.year} · {y.count}
                        </span>
                        <span>{signed(y.total)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card className="px-3 py-1">
                <TxRows
                  list={showAll ? result.list : result.list.slice(0, TX_CAP)}
                  label={`Risultati per ${q}`}
                  withYear
                />
                {result.list.length > TX_CAP && !showAll && (
                  <button
                    type="button"
                    className="mt-1 min-h-10 w-full rounded-lg text-sm font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    onClick={() => setShowAll(true)}
                  >
                    Mostra tutte ({result.list.length})
                  </button>
                )}
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  )
}

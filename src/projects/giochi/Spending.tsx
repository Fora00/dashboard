import { Fold, FOLD_CARD } from '../../components/Fold'
import { MUTED } from '../../components/text'
import type { BoardGame } from '../../lib/db'
import { euro } from '../money/moneyStats'
import { useMoneyTransactions } from '../money/useMoneyRows'
import { firstImport, gameYears } from './owned'
import { dayText } from './text'

/** Bought, sold and arrived, year by year. The money is Soldi's Gdt category: BG Stats has too few prices for a total. */
export function Spending({ games }: { games: readonly BoardGame[] }) {
  const tx = useMoneyTransactions()
  if (tx === undefined) return null
  const years = gameYears(tx, games)
  if (years.length === 0) return null
  const money = years.some((y) => y.bought + y.sold > 0)
  const from = tx.reduce((day, t) => (!day || t.date < day ? t.date : day), '')
  const owned = games.filter((g) => g.owned)
  const first = firstImport(games)
  const latest = years[0]!
  return (
    <div className={FOLD_CARD}>
      <Fold
        title="Comprati e spesi"
        {...(money && { summary: `${latest.year}: ${euro(latest.bought - latest.sold)} netti` })}
      >
        <table className="w-full text-right tabular-nums">
          <thead className={MUTED}>
            <tr>
              <th scope="col" className="py-1 text-left font-medium">
                Anno
              </th>
              {money && (
                <>
                  <th scope="col" className="font-medium">
                    Comprato
                  </th>
                  <th scope="col" className="font-medium">
                    Venduto
                  </th>
                  <th scope="col" className="font-medium">
                    Netto
                  </th>
                </>
              )}
              <th scope="col" className="font-medium">
                Arrivati
              </th>
            </tr>
          </thead>
          <tbody>
            {years.map((y) => {
              const known = y.year >= from.slice(0, 4)
              return (
                <tr key={y.year} className="border-t border-slate-100 dark:border-slate-800">
                  <th scope="row" className="py-2 text-left font-medium">
                    {y.year}
                  </th>
                  {money && (
                    <>
                      <td>{known ? euro(y.bought) : '–'}</td>
                      <td>{known ? euro(y.sold) : '–'}</td>
                      <td className="font-semibold">{known ? euro(y.bought - y.sold) : '–'}</td>
                    </>
                  )}
                  <td>{y.arrived}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className={`mt-3 space-y-1 ${MUTED}`}>
          <p>
            {money
              ? `I soldi vengono dalla categoria Gdt di Soldi, che parte dal ${dayText(from)}. Venduto comprende anche i rimborsi.`
              : 'Su questo dispositivo non ci sono i movimenti di Soldi: mancano le spese.'}
          </p>
          <p>
            Arrivati: i titoli che hai ancora, espansioni comprese, nell’anno in cui BG Stats li ha segnati come tuoi.
            {first && ` Quelli segnati il primo giorno (${dayText(first)}) non contano: c’erano già.`}
          </p>
          <p>
            Il prezzo in BG Stats c’è per {owned.filter((g) => g.price).length} titoli su {owned.length}: lo trovi nella
            pagina del gioco, qui non viene sommato.
          </p>
        </div>
      </Fold>
    </div>
  )
}

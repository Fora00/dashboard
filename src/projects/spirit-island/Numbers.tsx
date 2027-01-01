import { Card } from '../../components/Card'
import { MUTED } from '../../components/text'
import { Bars } from '../giochi/Bars'
import { VersusList } from '../giochi/VersusList'
import type { SpiritPlay } from './reader'
import { byDifficulty, bySpirit, byYear, ENOUGH, usualMinutes } from './insights'

/** What goes with winning: difficulty, the years, the spirits, the length. */
export function Numbers({ plays }: { plays: readonly SpiritPlay[] }) {
  const spirits = bySpirit(plays)
  const won = usualMinutes(plays, true)
  const lost = usualMinutes(plays, false)
  return (
    <>
      <Card>
        <h2 className="font-semibold">Quanto vinci, per difficoltà</h2>
        <Bars
          rows={byDifficulty(plays).map((b) => {
            const width = b.plays > 0 ? Math.round((100 * b.won) / b.plays) : 0
            return {
              label: b.label,
              width,
              text: b.plays === 0 ? 'nessuna partita' : `${width}% (${b.won} su ${b.plays})`,
            }
          })}
        />
      </Card>
      <Card>
        <h2 className="font-semibold">Stai migliorando?</h2>
        <p className={`mt-1 ${MUTED}`}>
          Vittorie in più o in meno di quelle attese. Le attese vengono dalle tue percentuali qui sopra, alla difficoltà
          a cui hai giocato: così un anno di partite difficili non sembra un anno storto.
        </p>
        <VersusList rows={byYear(plays)} />
      </Card>
      {spirits.length > 0 && (
        <Card>
          <h2 className="font-semibold">Con quali spiriti rendi di più</h2>
          <p className={`mt-1 ${MUTED}`}>
            Stesso conto, per gli spiriti con almeno {ENOUGH} partite. Sono numeri piccoli: una o due vittorie di
            differenza possono essere solo fortuna.
          </p>
          <VersusList rows={spirits} />
        </Card>
      )}
      {won !== null && lost !== null && (
        <Card>
          <h2 className="font-semibold">Quanto dura</h2>
          <p className="mt-1 text-sm">
            Di solito {won} minuti quando vinci, {lost} quando perdi.
          </p>
        </Card>
      )}
    </>
  )
}

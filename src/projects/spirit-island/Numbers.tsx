import { Card } from '../../components/Card'
import { Fold, FOLD_CARD } from '../../components/Fold'
import { Stat } from '../../components/Stat'
import { MUTED } from '../../components/text'
import { Bars } from '../giochi/Bars'
import { VersusList } from '../giochi/VersusList'
import type { SpiritPlay } from './reader'
import { countText, decimal } from '../giochi/text'
import {
  byAdversary,
  byComplexity,
  byDifficulty,
  byMap,
  bySpirit,
  byTable,
  byYear,
  ENOUGH,
  minutesByTable,
  PAIR,
  pairs,
  scoreBands,
  streaks,
  usualMinutes,
} from './insights'

const TOP = 12

/** What goes with winning: difficulty, the years, the spirits, the length. */
export function Numbers({ plays }: { plays: readonly SpiritPlay[] }) {
  const spirits = bySpirit(plays)
  const won = usualMinutes(plays, true)
  const lost = usualMinutes(plays, false)
  const run = streaks(plays)
  const maps = byMap(plays)
  const couples = pairs(plays)
  const bands = scoreBands(plays)
  const times = minutesByTable(plays)
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="vittorie di fila, il record" value={String(run.longest)} />
        <Stat label="vittorie di fila, adesso" value={String(run.now)} />
      </div>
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
      <div className={FOLD_CARD}>
        <Fold title="Contro quali avversari">
          <p className={MUTED}>Vittorie in più o in meno di quelle attese a quella difficoltà.</p>
          <VersusList rows={byAdversary(plays)} />
        </Fold>
        <Fold title="Da solo o in quanti">
          <VersusList rows={byTable(plays)} />
        </Fold>
        <Fold title="Spiriti facili o difficili">
          <p className={MUTED}>Una partita con spiriti di complessità diversa conta in ognuna.</p>
          <VersusList rows={byComplexity(plays)} />
        </Fold>
        {maps.length > 1 && (
          <Fold title="Mappa normale o tematica">
            <VersusList rows={maps} />
          </Fold>
        )}
        {couples.length > 0 && (
          <Fold title="Coppie di spiriti">
            <p className={MUTED}>Almeno {PAIR} partite allo stesso tavolo, anche tuo da solo.</p>
            <ul className="mt-3 space-y-2">
              {couples.slice(0, TOP).map((c) => (
                <li key={c.name} className="flex justify-between gap-3">
                  <span className="min-w-0">{c.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {c.won} vinte su {c.plays}
                  </span>
                </li>
              ))}
            </ul>
          </Fold>
        )}
        {bands.length > 0 && (
          <Fold title="Punteggi delle vittorie, per difficoltà">
            <ul className="space-y-2">
              {bands.map((b) => (
                <li key={b.label} className="flex justify-between gap-3">
                  <span>{b.label}</span>
                  <span className="text-right tabular-nums">
                    di solito {decimal(b.usual)}, il migliore {b.best}
                    <span className={`block ${MUTED}`}>{countText(b.plays)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Fold>
        )}
        {times.length > 0 && (
          <Fold title="Quanto dura">
            <ul className="space-y-2">
              {times.map((t) => (
                <li key={t.seats} className="flex justify-between gap-3">
                  <span>{t.seats === 1 ? 'Da solo' : `In ${t.seats}`}</span>
                  <span className="tabular-nums">
                    {t.minutes} min ({countText(t.plays)})
                  </span>
                </li>
              ))}
            </ul>
            {won !== null && lost !== null && (
              <p className="mt-3">
                Di solito {won} minuti quando vinci, {lost} quando perdi.
              </p>
            )}
          </Fold>
        )}
      </div>
    </>
  )
}

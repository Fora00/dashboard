import { Card } from '../../components/Card'
import { MUTED } from '../../components/text'
import type { SpiritPlay } from '../../lib/db'
import { byDifficulty, bySpirit, byYear, ENOUGH, usualMinutes, type Versus } from './insights'

const oneDecimal = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })

/** Won against expected, one row each: "+4,5". */
function VersusList({ rows }: { rows: readonly Versus[] }) {
  return (
    <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
      {rows.map((r) => {
        const diff = Math.round((r.won - r.expected) * 10) / 10
        return (
          <li key={r.name} className="flex min-h-11 items-center justify-between gap-3 py-1 text-sm">
            <span className="min-w-0">
              {r.name}
              <span className={`block ${MUTED}`}>
                {r.won} vinte su {r.plays}, attese {oneDecimal(r.expected)}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {diff > 0 ? '+' : diff < 0 ? '−' : ''}
              {oneDecimal(Math.abs(diff))}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** What goes with winning: difficulty, the years, the spirits, the length. */
export function Numbers({ plays }: { plays: readonly SpiritPlay[] }) {
  const spirits = bySpirit(plays)
  const won = usualMinutes(plays, true)
  const lost = usualMinutes(plays, false)
  return (
    <>
      <Card>
        <h2 className="font-semibold">Quanto vinci, per difficoltà</h2>
        <ul className="mt-3 space-y-3">
          {byDifficulty(plays).map((b) => {
            const rate = b.plays > 0 ? Math.round((100 * b.won) / b.plays) : 0
            return (
              <li key={b.label} className="text-sm">
                <div className="flex justify-between gap-3">
                  <span>{b.label}</span>
                  <span className="tabular-nums">
                    {b.plays === 0 ? 'nessuna partita' : `${rate}% (${b.won} su ${b.plays})`}
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-(--accent-border)" style={{ width: `${rate}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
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

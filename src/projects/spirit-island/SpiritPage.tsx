import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Stat } from '../../components/Stat'
import { MUTED } from '../../components/text'
import type { SpiritPlay } from './reader'
import { companions, filterPlays, tally, type Filter } from './history'
import { bySpirit, playersOf } from './insights'
import { LadderGrid } from './Ladder'
import { POWERS, SPIRIT_INFO } from './spiritNames'
import { WikiLink } from './WikiLink'

/** One spirit: what is printed on its board, its games, and who it was played with. */
export function SpiritPage(props: {
  name: string
  plays: readonly SpiritPlay[]
  onPick: (f: Partial<Filter>) => void
  onBack: () => void
}) {
  const { name, plays, onPick, onBack } = props
  const info = SPIRIT_INFO.find((s) => s.name === name)
  const mine = filterPlays(plays, { spirit: name })
  const t = tally(mine)
  const versus = bySpirit(plays).find((v) => v.name === name)
  const more = versus ? versus.won - versus.expected : 0
  const friends = companions(plays, name)
  const players = playersOf(mine, name)
  return (
    <>
      <Button variant="ghost" onClick={onBack}>
        ← Tutti gli spiriti
      </Button>
      <Card className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{name}</h2>
            {info && (
              <p className={MUTED}>
                {info.box}, complessità {info.complexity}
              </p>
            )}
          </div>
          <span className="shrink-0 text-sm">
            <WikiLink name={name}>Wiki ↗</WikiLink>
          </span>
        </div>
        {info && (
          <div>
            <ul className="space-y-1.5">
              {POWERS.map((label, i) => (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <span className="w-20 shrink-0">{label}</span>
                  <span aria-hidden="true" className="flex flex-1 gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`h-2 flex-1 rounded-full ${n <= info.powers[i]! ? 'bg-(--accent-border)' : 'bg-slate-100 dark:bg-slate-800'}`}
                      />
                    ))}
                  </span>
                  <span className="w-4 shrink-0 text-right tabular-nums">{info.powers[i]}</span>
                </li>
              ))}
            </ul>
            <p className={`mt-2 ${MUTED}`}>
              Dalla plancia: dice in cosa è più forte, non se lo è più di un altro spirito.
            </p>
          </div>
        )}
        {t.plays === 0 ? (
          <p className="text-sm">Qui non ci sono partite con questo spirito.</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Stat label={t.plays === 1 ? 'partita' : 'partite'} value={String(t.plays)} />
              <Stat label="vinte" value={String(t.won)} sub={`${Math.round((100 * t.won) / t.plays)}%`} />
              <Stat label="punteggio migliore" value={t.best === null ? '–' : String(t.best)} />
            </div>
            {versus && (
              <p className="text-sm">
                {Math.abs(more) < 1
                  ? 'Vinci quanto ci si aspetta alla difficoltà a cui lo giochi.'
                  : `Vinci ${more > 0 ? 'più' : 'meno'} di quanto ci si aspetta alla difficoltà a cui lo giochi: ${versus.won} vittorie, attese ${versus.expected.toLocaleString('it-IT', { maximumFractionDigits: 1 })}.`}
              </p>
            )}
            <Button variant="ghost" className="w-full" onClick={() => onPick({ spirit: name })}>
              Vedi le partite
            </Button>
          </>
        )}
      </Card>
      {t.plays > 0 && (
        <Card className="space-y-3">
          <h3 className="font-semibold">Avversari, con questo spirito</h3>
          <LadderGrid plays={mine} onPick={(f) => onPick({ ...f, spirit: name })} />
        </Card>
      )}
      {players.length > 1 && (
        <Card>
          <h3 className="font-semibold">Chi l’ha giocato</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {players.map((p) => (
              <li key={p.name} className="flex justify-between gap-3">
                <span>{p.name}</span>
                <span className="shrink-0 tabular-nums">
                  {p.won} vinte su {p.plays}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {friends.length > 0 && (
        <Card>
          <h3 className="font-semibold">Giocato insieme a</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {friends.map((f) => (
              <li key={f.name} className="flex justify-between gap-3">
                <span>{f.name}</span>
                <span className="shrink-0 tabular-nums">
                  {f.won} vinte su {f.plays}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}

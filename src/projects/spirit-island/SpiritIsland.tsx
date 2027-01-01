import { useId, type ReactNode } from 'react'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { INPUT, SELECT } from '../../components/field'
import { PageHeader } from '../../components/PageHeader'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { MUTED } from '../../components/text'
import { usePersistedState } from '../../lib/safeStorage'
import {
  ADVERSARIES,
  BOXES,
  difficulty,
  MAP_DIFFICULTY,
  MAPS,
  NEW_GAME,
  sanitizeGame,
  SCENARIOS,
  score,
  type Game,
  type MapKind,
} from './score'

const MAP_LABELS: Record<MapKind, string> = {
  standard: 'Normale',
  'thematic-tokens': 'Tematica, con i segnalini',
  thematic: 'Tematica, senza segnalini',
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

/** A number with − and + beside it; it can also be typed. */
function Counter(props: {
  label: string
  hint?: string
  value: number
  min?: number
  max?: number
  onChange: (n: number) => void
}) {
  const { label, hint, value, min = 0, max = 99, onChange } = props
  const id = useId()
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n)))
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className={MUTED}>
            {hint}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          aria-label={`${label}: meno uno`}
          disabled={value <= min}
          onClick={() => set(value - 1)}
        >
          −
        </Button>
        <input
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => set(Math.trunc(Number(e.target.value)) || 0)}
          className={`${INPUT} w-16 px-1! text-center tabular-nums`}
        />
        <Button variant="ghost" aria-label={`${label}: più uno`} disabled={value >= max} onClick={() => set(value + 1)}>
          +
        </Button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  )
}

/** Spirit Island (/spirit-island): the score of a game, by the rulebook. The game being counted stays on this device. */
export function SpiritIsland() {
  const [game, setGame] = usePersistedState<Game>('dashboard:spirit-island', NEW_GAME, sanitizeGame)
  const set = (change: Partial<Game>) => setGame({ ...game, ...change })
  const adversary = ADVERSARIES.find((a) => a.id === game.adversary)
  const scenario = SCENARIOS.find((s) => s.id === game.scenario)
  const d = difficulty(game)
  const s = score(game)
  const per = game.players === 1 ? '' : ` ogni ${game.players}`

  const rows: [string, number][] = [
    [`Difficoltà ${signed(d).replace('+', '')} × ${game.won ? 5 : 2}`, s.difficulty],
    ...(game.won ? [['Vittoria', s.win] as [string, number]] : []),
    [game.won ? `${game.cardsLeft} carte nel mazzo × 2` : `${game.cardsOut} carte fuori dal mazzo`, s.cards],
    [`${game.dahan} Dahan, 1 punto${per}`, s.dahan],
    [`${game.blight} Blight, −1 punto${per}`, -s.blight],
  ]

  return (
    <div>
      <PageHeader emoji="🏝️" title="Spirit Island" subtitle="Il punteggio della partita, secondo il regolamento." />
      <div className="space-y-4">
        <Card className="space-y-4">
          <h2 className="font-semibold">Inizio partita: difficoltà {signed(d).replace('+', '')}</h2>
          <Field label="Avversario">
            <select className={SELECT} value={game.adversary} onChange={(e) => set({ adversary: e.target.value })}>
              <option value="">Nessuno</option>
              {BOXES.map((box) => (
                <optgroup key={box} label={box}>
                  {ADVERSARIES.filter((a) => a.box === box).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {adversary ? (
            <div>
              <p className="mb-1 text-sm font-medium">Livello</p>
              <SegmentedTabs
                kind="choice"
                variant="chips"
                label="Livello"
                className="grid grid-cols-7 gap-1"
                options={adversary.levels.map((_, level) => ({ id: String(level), label: level }))}
                value={String(game.level)}
                onChange={(v) => set({ level: Number(v) })}
              />
              <p className={`${MUTED} mt-1`}>
                Livello {game.level}: difficoltà {adversary.levels[game.level]}. Il livello 0 è quello base.
              </p>
            </div>
          ) : (
            <p className={MUTED}>Scegli l’avversario, poi il livello da 0 a 6.</p>
          )}
          {adversary?.id === 'england' && game.level === 6 && (
            <p className={MUTED}>La scheda dice 10. Molti la contano 11: se vuoi, metti +1 nella correzione.</p>
          )}
          <Field label="Scenario">
            <select className={SELECT} value={game.scenario} onChange={(e) => set({ scenario: e.target.value })}>
              <option value="">Nessuno</option>
              {BOXES.map((box) => (
                <optgroup key={box} label={box}>
                  {SCENARIOS.filter((x) => x.box === box).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} ({signed(x.difficulty)})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {scenario?.varies && (
            <p className={MUTED}>La difficoltà di questo scenario varia: controlla la scheda e usa la correzione.</p>
          )}
          <Field label="Mappa">
            <select
              className={SELECT}
              value={game.map}
              onChange={(e) => set({ map: MAPS.find((m) => m === e.target.value) ?? 'standard' })}
            >
              {MAPS.map((m) => (
                <option key={m} value={m}>
                  {MAP_LABELS[m]} ({signed(MAP_DIFFICULTY[m])})
                </option>
              ))}
            </select>
          </Field>
          <Counter
            label="Correzione"
            hint="Se la tua scheda riporta un altro numero."
            value={game.adjust}
            min={-20}
            max={20}
            onChange={(adjust) => set({ adjust })}
          />
        </Card>

        <Card className="space-y-4">
          <h2 className="font-semibold">Fine partita</h2>
          <SegmentedTabs
            kind="choice"
            label="Esito"
            options={[
              { id: 'won', label: 'Vittoria' },
              { id: 'lost', label: 'Sconfitta' },
            ]}
            value={game.won ? 'won' : 'lost'}
            onChange={(v) => set({ won: v === 'won' })}
          />
          <Counter label="Giocatori" value={game.players} min={1} max={6} onChange={(players) => set({ players })} />
          {game.won ? (
            <Counter
              label="Carte Invasori nel mazzo"
              hint="Solo quelle ancora da pescare."
              value={game.cardsLeft}
              onChange={(cardsLeft) => set({ cardsLeft })}
            />
          ) : (
            <Counter
              label="Carte Invasori fuori dal mazzo"
              hint="Scarti e carte scoperte sotto le azioni. Non quelle tolte in preparazione."
              value={game.cardsOut}
              onChange={(cardsOut) => set({ cardsOut })}
            />
          )}
          <Counter
            label="Dahan vivi"
            hint="Su tutta l’isola."
            value={game.dahan}
            onChange={(dahan) => set({ dahan })}
          />
          <Counter
            label="Blight sull’isola"
            hint="Non quelli sulla carta Blight."
            value={game.blight}
            onChange={(blight) => set({ blight })}
          />
        </Card>

        <Card>
          <div className="flex items-baseline justify-between" aria-live="polite">
            <h2 className="font-semibold">Punteggio</h2>
            <span className="text-4xl font-semibold tabular-nums">{signed(s.total).replace('+', '')}</span>
          </div>
          <dl className="mt-3 space-y-1 text-sm">
            {rows.map(([label, points]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-slate-600 dark:text-slate-300">{label}</dt>
                <dd className="tabular-nums">{signed(points)}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Button
          variant="ghost"
          className="w-full"
          onClick={() => set({ cardsLeft: 0, cardsOut: 0, dahan: 0, blight: 0 })}
        >
          Azzera i conteggi
        </Button>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { SELECT } from '../../components/field'
import { MUTED } from '../../components/text'
import { formatDate, parseDayKey } from '../../lib/dates'
import type { SpiritPlay } from './reader'
import { ME } from '../giochi/bgstats'
import { filterPlays, playerNames, spiritRows, tally, type Filter } from './history'
import { ADVERSARIES } from './score'
import { adversaryText } from './text'

const PAGE = 30
const LEVELS = ['0', '1', '2', '3', '4', '5', '6']

const date = (p: SpiritPlay) =>
  formatDate(parseDayKey(p.at.slice(0, 10)).getTime(), { day: 'numeric', month: 'short', year: 'numeric' }, 'it-IT')

function Pick(props: {
  label: string
  all: string
  value: string
  options: readonly { id: string; name: string }[]
  onChange: (v: string) => void
}) {
  return (
    <select
      className={SELECT}
      aria-label={props.label}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
    >
      <option value="">{props.all}</option>
      {props.options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  )
}

const same = (name: string) => ({ id: name, name })

/** Every game, newest first, by adversary, level, spirit and player. */
export function Plays(props: { plays: readonly SpiritPlay[]; filter: Filter; onFilter: (f: Filter) => void }) {
  const { plays, filter, onFilter } = props
  const [shown, setShown] = useState(PAGE)
  const set = (change: Partial<Filter>) => {
    setShown(PAGE)
    onFilter({ ...filter, ...change })
  }
  const found = filterPlays(plays, filter)
  const t = tally(found)
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Pick
          label="Avversario"
          all="Ogni avversario"
          value={filter.adversary}
          options={ADVERSARIES}
          onChange={(adversary) => set({ adversary })}
        />
        <Pick
          label="Livello"
          all="Ogni livello"
          value={filter.level}
          options={LEVELS.map((l) => ({ id: l, name: `Livello ${l}` }))}
          onChange={(level) => set({ level })}
        />
        <Pick
          label="Spirito"
          all="Ogni spirito"
          value={filter.spirit}
          options={spiritRows(plays)
            .rows.map((r) => same(r.name))
            .sort((a, b) => a.name.localeCompare(b.name))}
          onChange={(spirit) => set({ spirit })}
        />
        <Pick
          label="Giocatore"
          all="Ogni giocatore"
          value={filter.player}
          options={playerNames(plays)
            .filter((name) => name !== ME)
            .map(same)}
          onChange={(player) => set({ player })}
        />
      </div>
      <div className="flex min-h-10 items-center justify-between gap-3">
        <p role="status" className="text-sm">
          {t.plays} {t.plays === 1 ? 'partita' : 'partite'}, {t.won} {t.won === 1 ? 'vinta' : 'vinte'}
          {t.best !== null && `, punteggio migliore ${t.best}`}
        </p>
        {Object.values(filter).some(Boolean) && (
          <Button
            variant="ghost"
            className="shrink-0"
            onClick={() => set({ company: '', adversary: '', level: '', spirit: '', player: '' })}
          >
            Togli i filtri
          </Button>
        )}
      </div>
      {found.length === 0 ? (
        <EmptyState emoji="🏝️" title="Nessuna partita così" />
      ) : (
        <Card className="overflow-hidden p-0!">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {found.slice(0, shown).map((p) => (
              <li key={p.id} className="space-y-1 px-4 py-3 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{adversaryText(p)}</span>
                  <span className="shrink-0 tabular-nums">
                    {p.won ? '✓ Vinta' : '✗ Persa'}
                    {p.score !== null && `, ${p.score}`}
                  </span>
                </div>
                <ul>
                  {p.seats.map((s, i) => (
                    <li key={i}>
                      {s.player}: {s.spirits.join(' e ') || 'spirito non segnato'}
                    </li>
                  ))}
                </ul>
                <p className={MUTED}>
                  {[date(p), p.minutes !== null && `${p.minutes} min`, p.place, p.note && `“${p.note}”`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {found.length > shown && (
        <Button variant="ghost" className="w-full" onClick={() => setShown(shown + PAGE)}>
          Mostra altre {Math.min(PAGE, found.length - shown)}
        </Button>
      )}
    </>
  )
}

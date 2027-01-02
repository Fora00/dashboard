import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { SELECT } from '../../components/field'
import { FOCUS_RING_INSET } from '../../components/focus'
import { Fold, FOLD_CARD } from '../../components/Fold'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { Stat } from '../../components/Stat'
import { MUTED } from '../../components/text'
import { formatDate, parseDayKey } from '../../lib/dates'
import type { BoardPlay } from '../../lib/db'
import { Bars } from './Bars'
import { lengthBands, places, tableSizes, type Count } from './details'
import { gameRows, personPath } from './games'
import { people, pick, summary, timeline, wins, years, type Company } from './stats'

const COMPANY: readonly { id: Company; label: string }[] = [
  { id: '', label: 'Tutte' },
  { id: 'solo', label: 'Da solo' },
  { id: 'group', label: 'In compagnia' },
]
const TOP = 10

const number = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 0 })
const month = (key: string) => formatDate(parseDayKey(`${key}-01`).getTime(), { month: 'long' }, 'it-IT')

function Counts({ rows }: { rows: readonly Count[] }) {
  const most = Math.max(1, ...rows.map((r) => r.plays))
  return <Bars rows={rows.map((r) => ({ label: r.label, text: number(r.plays), width: (100 * r.plays) / most }))} />
}

/** The figures of the whole history, or of one year, alone or in company. */
export function Overview(props: {
  plays: readonly BoardPlay[]
  year: string
  company: Company
  onFilter: (f: { year: string; company: Company }) => void
}) {
  const { plays, year, company, onFilter } = props
  const here = pick(plays, { year, company })
  const s = summary(here, plays)
  const periods = timeline(here, year)
  const most = Math.max(1, ...periods.map((p) => p.plays))
  const games = gameRows(here)
    .filter((g) => g.plays > 0)
    .slice(0, TOP)
  const friends = people(here).slice(0, TOP)
  const w = wins(here)
  return (
    <div className="space-y-4">
      <select
        className={SELECT}
        aria-label="Anno"
        value={year}
        onChange={(e) => onFilter({ year: e.target.value, company })}
      >
        <option value="">Tutti gli anni</option>
        {years(plays)
          .reverse()
          .map((y) => (
            <option key={y}>{y}</option>
          ))}
      </select>
      <SegmentedTabs
        kind="choice"
        variant="chips"
        label="Con chi"
        className="grid grid-cols-3 gap-1"
        options={COMPANY}
        value={company}
        onChange={(c) => onFilter({ year, company: c })}
      />
      <div className="grid grid-cols-3 gap-2">
        <Stat label="partite" value={number(s.plays)} />
        <Stat label="ore segnate" value={number(s.minutes / 60)} />
        <Stat label="giorni di gioco" value={number(s.days)} />
        <Stat label="giochi diversi" value={number(s.games)} />
        {year && <Stat label="giocati per la prima volta" value={number(s.fresh)} />}
        <Stat label="indice H" value={number(s.h)} sub={`${s.h} giochi con almeno ${s.h} partite`} />
      </div>
      <Card>
        <h2 className="font-semibold">{year ? 'Mese per mese' : 'Anno per anno'}</h2>
        <Bars
          rows={periods.map((p) => ({
            label: year ? month(p.key) : p.key,
            text: number(p.plays),
            width: (100 * p.plays) / most,
          }))}
        />
      </Card>
      {w.coop.plays + w.versus.plays > 0 && (
        <Card>
          <h2 className="font-semibold">Vittorie in compagnia</h2>
          {w.coop.plays > 0 && (
            <p className="mt-2 text-sm">
              Cooperativi: {w.coop.won} vinte su {w.coop.plays} ({Math.round((100 * w.coop.won) / w.coop.plays)}%).
            </p>
          )}
          {w.versus.plays > 0 && (
            <p className="mt-2 text-sm">
              Competitivi: {w.versus.won} vinte su {w.versus.plays}. A caso sarebbero {number(w.versus.expected)}.
            </p>
          )}
        </Card>
      )}
      {games.length > 0 && (
        <Card className="overflow-hidden p-0!">
          <h2 className="px-4 pt-4 font-semibold">I più giocati</h2>
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {games.map((g) => (
              <li key={g.game}>
                <Link
                  to={g.path}
                  className={`flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm ${FOCUS_RING_INSET}`}
                >
                  <span className="min-w-0">{g.name}</span>
                  <span className="shrink-0 tabular-nums">{g.plays}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {friends.length > 0 && (
        <Card>
          <h2 className="font-semibold">Con chi giochi di più</h2>
          <p className={`mt-1 ${MUTED}`}>Tocca un nome per vedere le partite insieme.</p>
          <Bars
            rows={friends.map((f) => ({
              to: personPath(f.name),
              label: f.name,
              text: number(f.plays),
              width: (100 * f.plays) / friends[0]!.plays,
            }))}
          />
        </Card>
      )}
      {s.plays > 0 && (
        <div className={FOLD_CARD}>
          <Fold title="In quanti si gioca">
            <Counts rows={tableSizes(here)} />
          </Fold>
          <Fold title="Quanto durano">
            <Counts rows={lengthBands(here)} />
          </Fold>
          <Fold title="Dove">
            <Counts rows={places(here).slice(0, TOP)} />
          </Fold>
        </div>
      )}
      {s.plays === 0 && <p className={MUTED}>Nessuna partita con questi filtri.</p>}
    </div>
  )
}

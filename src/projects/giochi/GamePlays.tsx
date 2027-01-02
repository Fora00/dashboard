import { useState, type ReactNode } from 'react'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { SELECT } from '../../components/field'
import { Fold, FOLD_CARD } from '../../components/Fold'
import { Stat } from '../../components/Stat'
import { MUTED } from '../../components/text'
import type { BoardGame, BoardPlay } from '../../lib/db'
import { Bars } from './Bars'
import { byOpponent, byRole, byTable, byVariant, scores, type Scores, type Used } from './details'
import { personPath } from './games'
import { statusOf } from './owned'
import { lengths, others, people, summary, timeline, wins, years } from './stats'
import { boxText, countText, dayText, decimal } from './text'
import { VersusList } from './VersusList'

const PAGE = 30
const TOP = 12
/** Games with one person before they say anything about one title. */
const LEAST = 3

function UsedList({ rows }: { rows: readonly Used[] }) {
  return (
    <ul className="space-y-2">
      {rows.slice(0, TOP).map((r) => (
        <li key={r.name} className="flex justify-between gap-3">
          <span className="min-w-0">{r.name}</span>
          <span className="shrink-0 tabular-nums">
            {countText(r.plays)}
            {r.company > 0 && <span className={`block text-right ${MUTED}`}>{`${r.won} vinte su ${r.company}`}</span>}
          </span>
        </li>
      ))}
      {rows.length > TOP && <li className={MUTED}>e altri {rows.length - TOP}</li>}
    </ul>
  )
}

function ScoreLines({ label, s }: { label: string; s: Scores }) {
  return (
    <p>
      {label}: di solito {decimal(s.usual)}, il migliore {decimal(s.best)} ({dayText(s.bestAt)}), su{' '}
      {countText(s.plays)}.{s.winning !== null && ` Chi vince ne fa di solito ${decimal(s.winning)}.`}
    </p>
  )
}

function statusText(game: BoardGame): string {
  switch (statusOf(game)) {
    case 'owned':
      return game.since ? `Tra i tuoi giochi dal ${dayText(game.since)}` : 'Tra i tuoi giochi'
    case 'coming':
      return 'In arrivo'
    case 'past':
      return 'L’hai avuto, ora non più'
    case 'other':
      return 'Non è tra i tuoi giochi'
    case undefined:
      return ''
  }
}

/** What BG Stats knows of the box and of the owner's copy. */
function Copy({ game }: { game: BoardGame }) {
  const facts = [
    boxText(game),
    statusText(game),
    game.forTrade && 'Da vendere o scambiare',
    game.price &&
      `Prezzo segnato: ${game.price.amount.toLocaleString('it-IT', { style: 'currency', currency: game.price.currency })}`,
    game.rating !== null && `Il tuo voto: ${decimal(game.rating)}`,
  ].filter(Boolean)
  return facts.length === 0 ? null : <p className="text-sm">{facts.join(' · ')}</p>
}

function Logged({ plays }: { plays: readonly BoardPlay[] }) {
  const [year, setYear] = useState('')
  const [who, setWho] = useState('')
  const [shown, setShown] = useState(PAGE)
  const found = plays.filter((p) => p.at.startsWith(year) && (!who || others(p).includes(who)))
  const pick = (label: string, all: string, value: string, options: readonly string[], set: (v: string) => void) => (
    <select
      className={SELECT}
      aria-label={label}
      value={value}
      onChange={(e) => {
        set(e.target.value)
        setShown(PAGE)
      }}
    >
      <option value="">{all}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Le partite</h2>
      {plays.length > 5 && (
        <div className="grid grid-cols-2 gap-2">
          {pick('Anno', 'Tutti gli anni', year, years(plays).reverse(), setYear)}
          {pick(
            'Con chi',
            'Con chiunque',
            who,
            people(plays).map((p) => p.name),
            setWho,
          )}
        </div>
      )}
      <p role="status" className={MUTED}>
        {countText(found.length)}
      </p>
      {found.length > 0 && (
        <Card className="overflow-hidden p-0!">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {found.slice(0, shown).map((p) => (
              <li key={p.id} className="space-y-1 px-4 py-3 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{dayText(p.at)}</span>
                  {p.alone && <span className={MUTED}>Da solo</span>}
                </div>
                <ul>
                  {p.seats.map((s, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span className="min-w-0">
                        {s.player}
                        {s.role && `: ${s.role}`}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {[s.score, s.winner && '✓ Vince'].filter(Boolean).join(', ')}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className={MUTED}>
                  {[p.minutes !== null && `${p.minutes} min`, p.place, p.variant, p.comment && `“${p.comment}”`]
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
    </section>
  )
}

/** One title: its figures, then its games as BG Stats has them, newest first. For the titles without a section. */
export function GamePlays({ plays, game }: { plays: readonly BoardPlay[]; game: BoardGame | undefined }) {
  if (plays.length === 0)
    return (
      <Card className="space-y-2">
        {game && <Copy game={game} />}
        <p className="text-sm">Ancora nessuna partita.</p>
      </Card>
    )
  const s = summary(plays, plays)
  const w = wins(plays)
  const company = w.coop.plays > 0 ? w.coop : w.versus
  const times = lengths(plays)
  const low = game?.lowWins ?? false
  const alone = scores(
    plays.filter((p) => p.alone),
    low,
  )
  const group = scores(
    plays.filter((p) => !p.alone),
    low,
  )
  const periods = timeline(plays, '')
  const most = Math.max(...periods.map((p) => p.plays))
  const tables = byTable(plays)
  const opponents = byOpponent(plays, LEAST)
  const roles = byRole(plays)
  const variants = byVariant(plays)
  const details: [title: string, summary: string, content: ReactNode][] = []
  if (alone || group)
    details.push([
      'Punteggi',
      `record ${decimal((group ?? alone)!.best)}`,
      <div key="scores" className="space-y-2">
        {group && <ScoreLines label="In compagnia" s={group} />}
        {alone && <ScoreLines label="Da solo" s={alone} />}
        {low && <p className={MUTED}>In questo gioco vince il punteggio più basso.</p>}
      </div>,
    ])
  if (periods.length > 1)
    details.push([
      'Anno per anno',
      `dal ${periods[0]!.key}`,
      <Bars
        key="years"
        rows={periods.map((p) => ({ label: p.key, text: String(p.plays), width: (100 * p.plays) / most }))}
      />,
    ])
  if (tables.length > 0)
    details.push([
      'Quanto vinci, per tavolo',
      `${w.versus.won} su ${w.versus.plays}`,
      <VersusList key="t" rows={tables} />,
    ])
  if (opponents.length > 0)
    details.push([
      'Contro chi',
      '',
      <div key="who">
        <p className={MUTED}>Le tue vittorie quando questa persona è al tavolo, con almeno {LEAST} partite.</p>
        <VersusList rows={opponents} link={personPath} />
      </div>,
    ])
  if (roles.length > 1) details.push(['Con cosa giochi', String(roles.length), <UsedList key="roles" rows={roles} />])
  if (variants.length > 1)
    details.push(['Mappe e varianti', String(variants.length), <UsedList key="variants" rows={variants} />])
  if (times.length > 0)
    details.push([
      'Quanto dura di solito',
      times.length === 1 ? `${times[0]!.minutes} min` : '',
      <ul key="times" className="space-y-1">
        {times.map((t) => (
          <li key={t.seats} className="flex justify-between gap-3">
            <span>{t.seats === 1 ? 'Da solo' : `In ${t.seats}`}</span>
            <span className="tabular-nums">
              {t.minutes} min ({countText(t.plays)})
            </span>
          </li>
        ))}
      </ul>,
    ])
  return (
    <div className="space-y-4">
      {game && <Copy game={game} />}
      <div className="grid grid-cols-3 gap-2">
        <Stat label="ore segnate" value={(s.minutes / 60).toLocaleString('it-IT', { maximumFractionDigits: 0 })} />
        <Stat label="da solo" value={String(plays.filter((p) => p.alone).length)} />
        <Stat
          label="vinte in compagnia"
          value={company.plays > 0 ? `${company.won} su ${company.plays}` : '–'}
          sub={w.coop.plays === 0 && w.versus.plays > 0 ? `a caso ${decimal(w.versus.expected)}` : undefined}
        />
      </div>
      {details.length > 0 && (
        <div className={FOLD_CARD}>
          {details.map(([title, text, content]) => (
            <Fold key={title} title={title} {...(text && { summary: text })}>
              {content}
            </Fold>
          ))}
        </div>
      )}
      <Logged plays={plays} />
    </div>
  )
}

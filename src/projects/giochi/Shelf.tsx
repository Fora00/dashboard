import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { INPUT, SELECT } from '../../components/field'
import { FOCUS_RING_INSET } from '../../components/focus'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { Stat } from '../../components/Stat'
import { MUTED } from '../../components/text'
import type { BoardGame, BoardGameStatus, BoardPlay } from '../../lib/db'
import { gamePath } from './games'
import {
  ESSENTIAL_PLAYS,
  isEssential,
  seatsFit,
  shelf,
  sortShelf,
  statusOf,
  type ShelfOrder,
  type ShelfRow,
} from './owned'
import { Spending } from './Spending'
import { boxText, countText, dayText } from './text'

const PAGE = 30
const STATUSES: readonly { id: BoardGameStatus; label: string }[] = [
  { id: 'owned', label: 'Ce l’ho' },
  { id: 'coming', label: 'In arrivo' },
  { id: 'past', label: 'Avuti' },
  { id: 'other', label: 'Non miei' },
]
const KINDS = [
  { id: 'games', label: 'Giochi' },
  { id: 'essential', label: '★ Essenziali' },
  { id: 'never', label: 'Mai giocati' },
  { id: 'expansions', label: 'Espansioni' },
  { id: 'trade', label: 'Da vendere o scambiare' },
] as const
type Kind = (typeof KINDS)[number]['id']

const ORDERS: readonly { id: ShelfOrder; label: string }[] = [
  { id: 'plays', label: 'I più giocati' },
  { id: 'rest', label: 'Fermi da più tempo' },
  { id: 'new', label: 'Ultimi arrivati' },
  { id: 'name', label: 'In ordine alfabetico' },
]
const SEATS = [1, 2, 3, 4, 5, 6, 7, 8]

const IS_KIND: Record<Kind, (r: ShelfRow) => boolean> = {
  games: (r) => !r.game.expansion,
  essential: isEssential,
  never: (r) => !r.game.expansion && r.plays === 0,
  expansions: (r) => r.game.expansion,
  trade: (r) => r.game.forTrade === true,
}

function Row({ row }: { row: ShelfRow }) {
  const { game, plays, last, sizes } = row
  const about = [
    boxText(game),
    game.forTrade && 'da vendere o scambiare',
    plays > 0 && `${countText(plays)}, l’ultima il ${dayText(last)}`,
    sizes.length > 1 && `giocato in ${sizes.join(', ')}`,
  ]
  return (
    <li>
      <Link to={gamePath(game.id)} className={`flex min-h-14 items-center gap-3 px-4 py-2 ${FOCUS_RING_INSET}`}>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">
            {game.name}
            {isEssential(row) && (
              <span role="img" aria-label="essenziale" className="ml-1.5 text-(--accent-border)">
                ★
              </span>
            )}
          </span>
          <span className={`block ${MUTED}`}>{about.filter(Boolean).join(' · ')}</span>
        </span>
        <span aria-hidden="true">→</span>
      </Link>
    </li>
  )
}

/** Every title by its status in BG Stats, the owned ones first; the figures and the money are of the owned ones only. */
export function Shelf({ games, plays }: { games: readonly BoardGame[]; plays: readonly BoardPlay[] }) {
  const [status, setStatus] = useState<BoardGameStatus>('owned')
  const [chosenKind, setKind] = useState<Kind>('games')
  const [chosenOrder, setOrder] = useState<ShelfOrder>('plays')
  const [seats, setSeats] = useState(0)
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const count = (s: BoardGameStatus) => games.filter((g) => statusOf(g) === s).length
  const known = games.some((g) => g.status !== undefined)
  if (!known && count('owned') === 0)
    return (
      <EmptyState
        emoji="📦"
        title="L’elenco dei tuoi giochi non c’è ancora"
        hint="Importa di nuovo l’export di BG Stats, qui sotto: l’elenco arriva con le partite."
      />
    )
  const rows = shelf(games, plays, status)
  const owned = status === 'owned'
  // Two choices exist only for some titles: elsewhere the first one takes their place.
  const kinds = KINDS.filter((k) => k.id !== 'trade' || rows.some(IS_KIND.trade))
  const kind = kinds.some((k) => k.id === chosenKind) ? chosenKind : 'games'
  const orders = ORDERS.filter((o) => o.id !== 'new' || owned)
  const order = orders.some((o) => o.id === chosenOrder) ? chosenOrder : 'plays'
  const change = (apply: () => void) => {
    apply()
    setShown(PAGE)
  }
  const wanted = query.trim().toLowerCase()
  const found = sortShelf(
    rows.filter((r) => IS_KIND[kind](r) && seatsFit(r.game, seats) && r.game.name.toLowerCase().includes(wanted)),
    order,
  )
  return (
    <div className="space-y-4">
      {known ? (
        <SegmentedTabs
          kind="choice"
          variant="chips"
          label="Stato"
          className="flex flex-wrap gap-1 *:flex-1 *:whitespace-nowrap"
          options={STATUSES.filter((s) => s.id !== 'coming' || count('coming') > 0).map((s) => ({
            id: s.id,
            label: `${s.label} ${count(s.id)}`,
          }))}
          value={status}
          onChange={(s) => change(() => setStatus(s))}
        />
      ) : (
        <p className={MUTED}>
          Importa di nuovo l’export di BG Stats, qui sotto, per vedere anche i giochi avuti, quelli non tuoi e quelli da
          vendere o scambiare.
        </p>
      )}
      {owned && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="giochi" value={String(rows.filter((r) => IS_KIND.games(r)).length)} />
            <Stat label="espansioni" value={String(rows.filter((r) => IS_KIND.expansions(r)).length)} />
            <Stat label="giochi mai giocati" value={String(rows.filter((r) => IS_KIND.never(r)).length)} />
          </div>
          <Spending games={games} />
        </>
      )}
      <SegmentedTabs
        kind="choice"
        variant="chips"
        label="Quali"
        className="grid grid-cols-2 gap-1 *:last:odd:col-span-2 sm:flex sm:*:flex-1"
        options={kinds}
        value={kind}
        onChange={(k) => change(() => setKind(k))}
      />
      <div className="grid grid-cols-2 gap-2">
        <select
          className={SELECT}
          aria-label="In quanti siete"
          value={seats}
          onChange={(e) => change(() => setSeats(Number(e.target.value)))}
        >
          <option value={0}>Per quanti siete</option>
          {SEATS.map((n) => (
            <option key={n} value={n}>
              {n === 1 ? 'Da solo' : `In ${n}`}
            </option>
          ))}
        </select>
        <select
          className={SELECT}
          aria-label="Ordine"
          value={order}
          onChange={(e) => change(() => setOrder(e.target.value as ShelfOrder))}
        >
          {orders.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <input
        type="search"
        className={INPUT}
        aria-label="Cerca un titolo"
        placeholder="Cerca un titolo"
        value={query}
        onChange={(e) => change(() => setQuery(e.target.value))}
      />
      <p role="status" className={MUTED}>
        {found.length === 1 ? '1 titolo' : `${found.length} titoli`}
        {kind === 'essential' && `: almeno ${ESSENTIAL_PLAYS} partite, e non sempre nello stesso numero`}
      </p>
      {found.length === 0 ? (
        <EmptyState emoji="📦" title="Nessun titolo così" />
      ) : (
        <Card className="overflow-hidden p-0!">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {found.slice(0, shown).map((r) => (
              <Row key={r.game.id} row={r} />
            ))}
          </ul>
        </Card>
      )}
      {found.length > shown && (
        <Button variant="ghost" className="w-full" onClick={() => setShown(shown + PAGE)}>
          Mostra altri {Math.min(PAGE, found.length - shown)}
        </Button>
      )}
    </div>
  )
}

import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { INPUT } from '../../components/field'
import { FOCUS_RING_INSET } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { ProjectIcon } from '../../components/ProjectIcon'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { SkeletonList } from '../../components/Skeleton'
import { MUTED } from '../../components/text'
import { Curiosities } from './Curiosities'
import { GamePlays } from './GamePlays'
import { gameRows, type GameRow } from './games'
import { ImportBox } from './ImportBox'
import { Overview } from './Overview'
import type { Company } from './stats'
import { useBoardPlays } from './store'
import { countText, dayText } from './text'

const PAGE = 30
const TABS = [
  { id: 'numeri', label: 'Numeri' },
  { id: 'curiosita', label: 'Curiosità' },
  { id: 'giochi', label: 'Tutti i giochi' },
] as const

function Row({ row }: { row: GameRow }) {
  return (
    <li>
      <Link to={row.path} className={`flex min-h-14 items-center gap-3 px-4 py-2 ${FOCUS_RING_INSET}`}>
        {row.section && <ProjectIcon project={row.section} />}
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{row.name}</span>
          <span className={`block ${MUTED}`}>
            {row.plays > 0 ? `${countText(row.plays)}, l’ultima il ${dayText(row.last)}` : 'Nessuna partita importata'}
          </span>
        </span>
        <span aria-hidden="true">→</span>
      </Link>
    </li>
  )
}

function GameList({ rows }: { rows: readonly GameRow[] }) {
  return (
    <Card className="overflow-hidden p-0!">
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {rows.map((r) => (
          <Row key={r.game} row={r} />
        ))}
      </ul>
    </Card>
  )
}

/** Board games (/giochi): the history of every game, read from BG Stats, with its figures. A game with a section of its own opens it; the
 *  others open their plain list of games (?gioco=). */
export function Giochi() {
  const plays = useBoardPlays()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const game = params.get('gioco')

  if (game) {
    const mine = plays?.filter((p) => p.game === game)
    return (
      <div>
        <PageHeader
          emoji="🎲"
          title={mine?.[0]?.name ?? 'Giochi da tavolo'}
          {...(mine?.length && { subtitle: countText(mine.length) })}
          back={{ to: '/giochi', label: 'Giochi da tavolo' }}
        />
        {mine === undefined ? (
          <SkeletonList rows={5} rowClassName="h-14" />
        ) : mine.length === 0 ? (
          <EmptyState emoji="🎲" title="Nessuna partita di questo gioco" />
        ) : (
          <GamePlays plays={mine} />
        )}
      </div>
    )
  }

  const tab = TABS.find((x) => x.id === params.get('vista'))?.id ?? 'numeri'
  const year = /^\d{4}$/.test(params.get('anno') ?? '') ? params.get('anno')! : ''
  const con = params.get('con')
  const company: Company = con === 'solo' || con === 'group' ? con : ''
  const rows = gameRows(plays ?? [])
  const wanted = query.trim().toLowerCase()
  const others = rows.filter((r) => !r.section && r.name.toLowerCase().includes(wanted))
  return (
    <div>
      <PageHeader emoji="🎲" title="Giochi da tavolo" />
      <div className="space-y-4">
        <GameList rows={rows.filter((r) => r.section)} />
        {plays === undefined ? (
          <SkeletonList rows={5} rowClassName="h-14" />
        ) : plays.length === 0 ? (
          <ImportBox plays={plays} />
        ) : (
          <>
            <SegmentedTabs
              label="Vista"
              options={TABS}
              value={tab}
              onChange={(vista) => setParams({ vista }, { replace: true })}
            />
            {tab === 'numeri' && (
              <Overview
                plays={plays}
                year={year}
                company={company}
                onFilter={(f) =>
                  setParams(
                    { vista: tab, ...(f.year && { anno: f.year }), ...(f.company && { con: f.company }) },
                    { replace: true },
                  )
                }
              />
            )}
            {tab === 'curiosita' && <Curiosities plays={plays} />}
            {tab === 'giochi' && (
              <>
                <ImportBox plays={plays} />
                <input
                  type="search"
                  className={INPUT}
                  aria-label="Cerca un gioco"
                  placeholder="Cerca un gioco"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setShown(PAGE)
                  }}
                />
                {others.length > 0 ? (
                  <GameList rows={others.slice(0, shown)} />
                ) : (
                  <EmptyState emoji="🎲" title="Nessun altro gioco con questo nome" />
                )}
                {others.length > shown && (
                  <Button variant="ghost" className="w-full" onClick={() => setShown(shown + PAGE)}>
                    Mostra altri {Math.min(PAGE, others.length - shown)}
                  </Button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

import { Link, useSearchParams } from 'react-router-dom'
import { buttonClass } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { PageHeader } from '../../components/PageHeader'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { SkeletonList } from '../../components/Skeleton'
import { reachable } from '../../lib/soloPage'
import { Calculator } from './Calculator'
import { filterPlays, type Company, type Filter } from './history'
import { Ladder } from './Ladder'
import { Numbers } from './Numbers'
import { Plays } from './Plays'
import { SpiritPage } from './SpiritPage'
import { Spirits } from './Spirits'
import { usePlays } from './store'

const TABS = [
  { id: 'punteggio', label: 'Punteggio' },
  { id: 'scala', label: 'Scala' },
  { id: 'spiriti', label: 'Spiriti' },
  { id: 'partite', label: 'Partite' },
  { id: 'numeri', label: 'Numeri' },
] as const
/** The history is imported in Giochi: without it, as in the solo app of the calculator alone, there is only the calculator. */
const HISTORY = reachable('giochi')
type Tab = (typeof TABS)[number]['id']

const COMPANY: readonly { id: Company; label: string }[] = [
  { id: '', label: 'Tutte' },
  { id: 'solo', label: 'Da solo' },
  { id: 'group', label: 'In compagnia' },
]

/** Spirit Island (/giochi/spirit-island): the score calculator and its games from the board games history. Alone in a solo app it is
 *  the calculator only. The tab and the filters are in the address, so Back undoes a tap on the ladder. */
export function SpiritIsland() {
  const plays = usePlays()
  const [params, setParams] = useSearchParams()
  const tab: Tab = (HISTORY && TABS.find((t) => t.id === params.get('vista'))?.id) || 'punteggio'
  const company = COMPANY.find((c) => c.id === params.get('con'))?.id ?? ''
  const filter: Filter = {
    company,
    adversary: params.get('avversario') ?? '',
    level: params.get('livello') ?? '',
    spirit: params.get('spirito') ?? '',
    player: params.get('giocatore') ?? '',
  }
  const go = (next: Record<string, string | undefined>, replace: boolean) =>
    setParams(Object.fromEntries(Object.entries(next).flatMap(([k, v]) => (v ? [[k, v]] : []))), { replace })
  const show = (f: Partial<Filter>, replace = false) => {
    const next = {
      vista: 'partite',
      con: f.company,
      avversario: f.adversary,
      livello: f.level,
      spirito: f.spirit,
      giocatore: f.player,
    }
    go(next, replace)
  }
  const here = filterPlays(plays ?? [], { company })

  return (
    <div>
      <PageHeader
        emoji="🏝️"
        title="Spirit Island"
        {...(HISTORY
          ? { back: { to: '/giochi', label: 'Giochi da tavolo' } }
          : { subtitle: 'Il punteggio della partita, secondo il regolamento.' })}
      />
      {HISTORY && (
        <div className="mb-4">
          <SegmentedTabs
            label="Vista"
            options={TABS}
            value={tab}
            onChange={(vista) => go({ vista, con: company }, true)}
          />
        </div>
      )}
      {tab === 'punteggio' ? (
        <Calculator plays={plays ?? []} />
      ) : plays === undefined ? (
        <SkeletonList rows={5} rowClassName="h-14" />
      ) : (
        <div className="space-y-4">
          {plays.length > 0 && (
            <SegmentedTabs
              kind="choice"
              variant="chips"
              label="Con chi"
              className="grid grid-cols-3 gap-1"
              options={COMPANY}
              value={company}
              onChange={(con) =>
                tab === 'partite'
                  ? show({ ...filter, company: con }, true)
                  : go({ vista: tab, con, ...(tab === 'spiriti' && { spirito: filter.spirit }) }, true)
              }
            />
          )}
          {here.length > 0 && tab === 'scala' && <Ladder plays={here} onPick={(f) => show({ ...f, company })} />}
          {plays.length > 0 && tab === 'spiriti' && filter.spirit && (
            <SpiritPage
              name={filter.spirit}
              plays={here}
              onPick={(f) => show({ ...f, company })}
              onBack={() => go({ vista: 'spiriti', con: company }, false)}
            />
          )}
          {here.length > 0 && tab === 'spiriti' && !filter.spirit && (
            <Spirits plays={here} onOpen={(spirito) => go({ vista: 'spiriti', con: company, spirito }, false)} />
          )}
          {here.length > 0 && tab === 'numeri' && <Numbers plays={here} />}
          {plays.length > 0 && tab === 'partite' && (
            <Plays plays={plays} filter={filter} onFilter={(f) => show(f, true)} />
          )}
          {plays.length === 0 && (
            <>
              <EmptyState emoji="🏝️" title="Nessuna partita" hint="Lo storico si importa in Giochi da tavolo." />
              <Link to="/giochi" className={buttonClass()}>
                Vai a Giochi da tavolo
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}

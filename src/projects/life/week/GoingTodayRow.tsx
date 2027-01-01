import { useGoingOn } from '../../events/usePlanned'
import type { PlannedEvent } from '../../events/types'
import { LinkRow } from './LinkRow'

const text = ({ event: e, at, timed, notice }: PlannedEvent) => {
  const told = notice === 'cancelled' ? '⚠️ Annullato' : notice === 'unlisted' ? '⚠️ Non più in elenco: controlla' : ''
  return [told, timed && at.slice(11, 16), e.title, e.venue ?? e.city].filter(Boolean).join(' · ')
}

/** Today's "Ci vado" events, one line each (events' own reader); nothing when there are none. */
export function GoingTodayRow({ day }: { day: string }) {
  return useGoingOn(day)?.map((p) => <LinkRow key={p.event.id} project="events" title="📍 Ci vado" summary={text(p)} />)
}

/** Today's events only saved, in one line: the first and how many more; nothing when there are none. */
export function SavedTodayRow({ day }: { day: string }) {
  const saved = useGoingOn(day, 'saved')
  const first = saved?.[0]
  if (!first) return null
  const more = saved.length > 1 ? `+${saved.length - 1} · ` : ''
  return <LinkRow project="events" title="★ Salvati oggi" summary={more + text(first)} />
}

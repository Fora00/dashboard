import { useGoingOn } from '../../events/usePlanned'
import { LinkRow } from './LinkRow'

/** Today's "Ci vado" events, one line each (events' own reader); nothing when there are none. */
export function GoingTodayRow({ day }: { day: string }) {
  const going = useGoingOn(day)
  return going?.map(({ event: e, at, timed, notice }) => {
    const told =
      notice === 'cancelled' ? '⚠️ Annullato' : notice === 'unlisted' ? '⚠️ Non più in elenco: controlla' : ''
    const summary = [told, timed && at.slice(11, 16), e.title, e.venue ?? e.city].filter(Boolean).join(' · ')
    return <LinkRow key={e.id} project="events" title="📍 Ci vado" summary={summary} />
  })
}

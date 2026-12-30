import type { EventItem } from '../types'
import { romeDayKey } from '../../../lib/dates'
import { thingsUrl } from '../../../lib/things'
import { formatRange, isSparseSeries, localDay, nextRealDate } from './dates.ts'
import { safeHttpUrl } from './load.ts'

// An event as a Things to-do.

function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`
}

/**
 * A single to-do: `things:///add?title=…&notes=…&when=YYYY-MM-DD`. `when` is
 * the start date if it is still in the future (a series: its next real date),
 * else today (ongoing events).
 */
export function buildThingsAddUrl(e: EventItem, now: number = Date.now()): string {
  const today = romeDayKey(now)
  const start = localDay((isSparseSeries(e) && nextRealDate(e, now)) || e.start)
  const when = start > today ? start : today
  const place = [e.venue, e.city].filter(Boolean).join(' · ')
  const notes = [formatRange(e), place, e.summary ? clip(e.summary, 200) : '', safeHttpUrl(e.url) ?? '']
    .filter(Boolean)
    .join('\n')
  return thingsUrl('add', { title: e.title, notes, when })
}

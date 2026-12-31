import type { EventItem } from './types'

/** Events per day shown before "altri N" (owner, 2026-11-02). */
export const DAY_CAP = 8
/** The same in "Settimana", the short list. */
export const WEEK_DAY_CAP = 3

export interface CappedDay {
  shown: EventItem[]
  /** Everything left out (behind "Altri N"). */
  hidden: number
  /** How many of `hidden` were folded for a low "Per te" score (EV1). */
  low: number
}

/**
 * The events of a day within the cap: the first `cap` in list order (already
 * ranked: ring, favourites, time), plus the ones that always stay (saved or
 * going, hand-added), which do not count. `hidden` is how many are left out.
 * With `isLow` ("Ordina per te" on), a low-score event is folded even when
 * the day is under the cap, and does not use up a place (EV1); kept events
 * never fold. `cap` = Infinity folds only the low ones.
 */
export function capDay(
  events: readonly EventItem[],
  cap: number,
  keep: (e: EventItem) => boolean,
  isLow?: (e: EventItem) => boolean,
): CappedDay {
  let used = 0
  let low = 0
  const shown = events.filter((e) => {
    if (keep(e)) return true
    if (isLow?.(e)) {
      low += 1
      return false
    }
    used += 1
    return used <= cap
  })
  return { shown, hidden: events.length - shown.length, low }
}

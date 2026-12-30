import type { EventsFile, EventSource } from './types'

/** A source failing for longer than this gets a line on the page (RV16); before, only the ⋯ menu lists it. */
export const STUCK_DAYS = 7

/**
 * The sources that have failed for over STUCK_DAYS, or never worked. Counted at the file's date, not today's:
 * an old offline copy says nothing on what happened since. Pure.
 */
export function stuckSources(file: Pick<EventsFile, 'generatedAt' | 'sources'>): EventSource[] {
  const at = Date.parse(file.generatedAt)
  return file.sources.filter(
    (s) => !s.ok && (s.lastSuccess === null || at - Date.parse(s.lastSuccess) > STUCK_DAYS * 86_400_000),
  )
}

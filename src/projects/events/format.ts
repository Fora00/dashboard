import type { EventItem } from './types'
import { currentTag } from './shared/vocabulary.ts'

// "Come" (format) filter: three tags the crawler puts in `tags`. No React.

export const FORMAT_CHIPS: { id: string; label: string }[] = [
  { id: 'social-friend', label: 'Nuovi amici' },
  { id: 'social-people', label: 'Conoscere gente' },
  { id: 'solo-ok', label: 'Da solo va bene' },
]

const SOCIAL = ['social-friend', 'social-people']
const SOLO = 'solo-ok'

export function formatLabel(id: string): string {
  return FORMAT_CHIPS.find((c) => c.id === id)?.label ?? id
}

/** Only known ids (an old id counts as today's), in chip order, no duplicates. */
export function cleanFormats(ids: readonly string[]): string[] {
  const now = ids.map(currentTag)
  return FORMAT_CHIPS.map((c) => c.id).filter((id) => now.includes(id))
}

/**
 * The social chips combine with OR; solo-ok is an AND constraint on top.
 * Nothing selected = every event.
 */
export function matchesFormat(e: EventItem, selected: string[]): boolean {
  const social = selected.filter((s) => SOCIAL.includes(s))
  if (social.length > 0 && !social.some((s) => e.tags.includes(s))) return false
  if (selected.includes(SOLO) && !e.tags.includes(SOLO)) return false
  return true
}

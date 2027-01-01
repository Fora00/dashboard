import type { LinkItem } from '../../lib/db'
import { normalize } from '../../lib/fuzzy'
import { displayHost, displayPath } from '../../lib/idn'

/** The address as stored plus as a person reads it: "xn--…" hosts and "%C3%A8" paths are found by their real letters. */
function address(url: string): string {
  try {
    const u = new URL(url)
    return `${url} ${displayHost(u.hostname)}${displayPath(u.pathname)}`
  } catch {
    return url
  }
}

/** The links holding every word typed in title, address or notes, in the order given; no words = all of them. */
export function searchLinks(links: readonly LinkItem[], query: string): LinkItem[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return [...links]
  return links.filter((l) => {
    const text = normalize([l.title, address(l.url), l.notes].join('\n'))
    return words.every((w) => text.includes(w))
  })
}

import type { EventItem, EventsFile } from '../types'

// Loading events.json and keeping scraped URLs safe.

/**
 * Links and images come from third-party sites via the crawler: only http(s)
 * URLs are rendered, so a `javascript:` URL in scraped data can never run.
 */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null
  } catch {
    return null
  }
}

export type FetchOutcome =
  | { kind: 'ok'; file: EventsFile }
  | { kind: 'missing' } // 404 or not JSON (dev server SPA fallback)
  | { kind: 'offline' } // network failure / bad schema

/** Minimal shape check: a usable id, title and parseable start. */
export function isValidEvent(e: unknown): e is EventItem {
  if (!e || typeof e !== 'object') return false
  const o = e as Record<string, unknown>
  return (
    typeof o.id === 'string' &&
    o.id !== '' &&
    typeof o.title === 'string' &&
    o.title !== '' &&
    typeof o.start === 'string' &&
    !Number.isNaN(Date.parse(o.start))
  )
}

/** Fetches events.json; never throws. Only schemaVersion 1 is accepted;
 *  malformed events are dropped instead of crashing the page. */
export async function fetchEventsFile(base: string = import.meta.env.BASE_URL): Promise<FetchOutcome> {
  let res: Response
  try {
    res = await fetch(`${base}events.json`, { cache: 'no-store' })
  } catch {
    return { kind: 'offline' }
  }
  if (res.status === 404) return { kind: 'missing' }
  if (!res.ok) return { kind: 'offline' }
  try {
    const file = (await res.json()) as Partial<EventsFile>
    if (file.schemaVersion !== 1 || !Array.isArray(file.events) || !Array.isArray(file.sources)) {
      return { kind: 'offline' }
    }
    return { kind: 'ok', file: { ...(file as EventsFile), events: file.events.filter(isValidEvent) } }
  } catch {
    return { kind: 'missing' }
  }
}

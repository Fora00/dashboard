import type { EventItem, EventsFile } from '../types'
import { currentTags } from '../shared/vocabulary.ts'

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
  | { kind: 'missing' } // 404, or a web page instead of the file (dev server SPA fallback)
  | { kind: 'offline' } // network failure, truncated download, bad schema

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

/**
 * The body of a 200 answer. Only an HTML page means "there is no file"; JSON
 * that does not parse is a download cut short, that is the network's fault
 * ('offline'), like a schema this app does not know. Malformed events are
 * dropped instead of crashing the page.
 */
export function readEventsText(text: string): FetchOutcome {
  if (/^\s*</.test(text)) return { kind: 'missing' }
  let file: Partial<EventsFile> | null
  try {
    file = JSON.parse(text) as Partial<EventsFile> | null
  } catch {
    return { kind: 'offline' }
  }
  if (file?.schemaVersion !== 1 || !Array.isArray(file.events) || !Array.isArray(file.sources)) {
    return { kind: 'offline' }
  }
  return { kind: 'ok', file: { ...(file as EventsFile), events: file.events.filter(isValidEvent) } }
}

/** Fetches events.json; never throws. Only schemaVersion 1 is accepted. */
export async function fetchEventsFile(base: string = import.meta.env.BASE_URL): Promise<FetchOutcome> {
  try {
    const res = await fetch(`${base}events.json`, { cache: 'no-store' })
    if (res.status === 404) return { kind: 'missing' }
    if (!res.ok) return { kind: 'offline' }
    return readEventsText(await res.text())
  } catch {
    return { kind: 'offline' }
  }
}

/** The file with today's tag ids: the offline copy may come from before a rename. */
export function withCurrentTags(file: EventsFile): EventsFile {
  const events = file.events.map((e) => {
    if (!Array.isArray(e.tags)) return e
    const tags = currentTags(e.tags)
    return tags === e.tags ? e : { ...e, tags: [...tags] }
  })
  return { ...file, events }
}

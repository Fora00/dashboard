// Mirrors the events.json schema (docs/EVENTS.md, schemaVersion 1). Kept
// separate from scripts/events on purpose. Unknown fields are ignored.

export interface EventSource {
  id: string
  name: string
  ok: boolean
  count: number
  error?: string
  lastSuccess: string | null
  /** Events of the last fetch that returned more than 0 (crawler health check). */
  lastNonZero?: number
  /** The source lost most of its events at once: probably broken (added 2026-12-30). */
  drop?: { from: number; since: string }
}

export interface EventItem {
  id: string
  title: string
  start: string
  end: string | null
  allDay: boolean
  ongoing: boolean
  venue: string | null
  city: string
  /** Area id (added 2026-09-29). Missing in older files: see areaOf() in model/taxonomy.ts. */
  area?: string
  /** 'home' | 'near' | 'spot' (added 2026-09-29). Missing in older files = 'home'. */
  ring?: string
  url: string
  source: string
  sources: string[]
  category: string
  tags: string[]
  description: string
  summary: string
  image: string | null
  occurrences: number
  /** A folded record's real dates: start instants like `start`, ascending (added 2026-12-30). Absent = unknown. */
  dates?: string[]
  /** Set by the page only: how long each of `dates` lasts, in minutes (a weekly hand-added event, custom.ts). */
  minutes?: number
  /** Called off by the organiser (added 2026-12-30). */
  cancelled?: true
  /** Set by the page only, never in the file: a marked event that events.json no longer lists (markState.ts). */
  unlisted?: true
  fetchedAt: string
  /** Hand-added spot event whose dates are not confirmed (added 2026-10-05). */
  datesTentative?: true
  /** UTC ISO time the id first appeared in events.json (added 2026-10-09). Absent = never "new". */
  firstSeen?: string
  /** Finer split of theatre/concerts/exhibitions/talks (added 2026-10-09). Absent = none recognised. */
  subcategory?: string
  /** True on every record of a recurring series (added 2026-10-14). */
  recurring?: true
  /** The series a recurring record belongs to (added 2026-10-14); `next` are start instants, `weekday` Monday = 0, null for a folded record. */
  series?: { id: string; cadence: string; weekday: number | null; count: number; next: string[] }
  /** Meetings of a cycle ("8 incontri"), when the text gives them (added 2026-10-14). */
  meetings?: number
}

export interface EventsFile {
  schemaVersion: 1
  generatedAt: string
  sources: EventSource[]
  events: EventItem[]
}

/** A saved or "Ci vado" event in a period, as planned.ts gives it to the other projects. */
export interface PlannedEvent {
  event: EventItem
  state: 'saved' | 'going'
  /** Start instant of the occurrence in the period: of that date, for a series. */
  at: string
  /** Has `at` a time of day? */
  timed: boolean
  /** Called off, or gone from the events list: to be told, never planned silently. */
  notice: 'cancelled' | 'unlisted' | null
}

// The owner's 👍 / 👎 on an event (src/projects/events/interest.ts). Here, not
// there, so src/lib/db.ts can name them without importing the events model.
export type InterestValue = 1 | -1

export interface InterestFeatures {
  /** Snapshot format, bumped if the fields change meaning. */
  v: 1
  /** categoryOf(): unknown crawler categories collapse to 'other'. */
  category: string
  tags: string[]
  city: string
  source: string
  sources: string[]
  /** 'home' | 'near' | 'spot'; missing in old files = 'home'. */
  ring: string
  /** areaOf(): the area id, derived from the city in old files. */
  area: string
  /** Day of the start in Europe/Rome, ISO numbering: 1 = Monday … 7 = Sunday. */
  weekday: number | null
  /** Hour of the start in Europe/Rome (0-23); null for all-day / date-only. */
  hour: number | null
  /** Subcategory id (lowercase-kebab, <= 40); absent when the event has none. Additive, v stays 1. */
  subcategory?: string
}

/** A manual pin on one interest feature (db.eventInterestProfile): it overrides what was learned. */
export type InterestPin = 'up' | 'down' | 'mute'

// Shared shapes for the events crawler. The public contract (events.json) is
// documented field by field in docs/EVENTS.md — keep the two in sync, and only
// make additive changes while schemaVersion is 1.
import type { CategoryId, TagId } from './tags.ts'
import type { AreaId, Ring } from './areas.ts'

/** One event as published in events.json. */
export interface Event {
  /** Stable id: 16 hex chars of sha1(source + source-native key). */
  id: string
  title: string
  /** ISO 8601 with the explicit Europe/Rome offset, e.g. 2026-10-04T20:30:00+02:00. */
  start: string
  /** Same format as `start`; null when the source gives no end. For allDay events: the LAST day (inclusive) at local midnight. */
  end: string | null
  allDay: boolean
  /** True when the event had already started and not yet ended at `generatedAt`. */
  ongoing: boolean
  venue: string | null
  city: string
  /** Region-sized bucket (scripts/events/areas.ts): the city map, else the adapter's area. Added 2026-09-29. */
  area: AreaId
  /** Distance ring: home (every category), near (interests only), spot (hand-curated far events). Added 2026-09-29. */
  ring: Ring
  url: string
  /** Adapter id of the record that was kept. */
  source: string
  /** Every adapter id that listed this event (dedup across sources); includes `source`. */
  sources: string[]
  category: CategoryId
  /** Every matching category id in priority order (always includes `category`), plus `kids` for children's/family events. */
  tags: TagId[]
  /** Finer split of theatre, concerts, exhibitions and talks only (ids in subcategories.ts SUBCATEGORIES); absent when no rule recognises the event, and always absent for other categories. Added 2026-10-09. */
  subcategory?: string
  /** Full plain text (HTML stripped, entities decoded), paragraphs separated by "\n\n", at most ~2000 chars. '' when none. */
  description: string
  /** One-line plain-text snippet, at most ~300 chars. '' when none. */
  summary: string
  /** Absolute https URL of the source's image for the event; never re-hosted. */
  image: string | null
  /** 1 normally; N when a series with many dates was folded into one span record. */
  occurrences: number
  /** The real dates of a folded record: start instants, same format as `start`, ascending; `start`/`end` are the first and last day. Absent on single records. Added 2026-12-30. */
  dates?: string[]
  /** Called off by the organiser; stays in the file so who marked it is told. Added 2026-12-30. */
  cancelled?: true
  /** When this record was last fetched from its source (ISO, UTC). */
  fetchedAt: string
  /** True only for hand-added spot events whose dates are not confirmed on the official site; the page shows "dates to be confirmed". Absent otherwise. Added 2026-10-05. */
  datesTentative?: true
  /** UTC ISO time this id first appeared in events.json; carried over from the previous file. Absent on events already published before it existed. Added 2026-10-09. */
  firstSeen?: string
  /** Number of meetings of a cycle ("8 incontri"), only with the `cycle` tag and only when the text gives it. Added 2026-10-14. */
  meetings?: number
  /** True on every record of a recurring series (weekly, fortnightly or monthly); the `recurring` tag says the same. Added 2026-10-14. */
  recurring?: true
  /** The series this record belongs to; present exactly when `recurring`. Added 2026-10-14. */
  series?: EventSeries
}

export type SeriesCadence = 'weekly' | 'biweekly' | 'monthly'

/** A recurring activity: separate records of one event on several dates (series.ts). Added 2026-10-14. */
export interface EventSeries {
  /** Stable id of the series: 16 hex chars, the same on every record of it. */
  id: string
  cadence: SeriesCadence
  /** Usual weekday, Monday = 0 … Sunday = 6; null for a folded record without `dates` (before 2026-12-30). */
  weekday: number | null
  /** Number of distinct dates in the window (the record's `occurrences` when folded). */
  count: number
  /** Up to 4 upcoming start instants (same format as `start`); empty for a folded record without `dates`. */
  next: string[]
}

/**
 * What an adapter returns: the source-specific part of an Event. The
 * orchestrator derives id, category, tags, ongoing, sources, occurrences and
 * fetchedAt, and applies the time window.
 */
export interface RawEvent {
  /** Source-native key, unique per occurrence (e.g. object id + start, or the URL). */
  nativeId: string
  /** Groups occurrences of one series (e.g. the object id); omit for one-off events. */
  seriesKey?: string
  title: string
  start: string
  end: string | null
  allDay: boolean
  venue: string | null
  city: string
  url: string
  /** Full text: HTML or plain text; the pipeline strips, keeps paragraphs and caps it. */
  description: string
  /** Short text from the source (abstract/intro); defaults to the start of `description`. */
  summary?: string
  image?: string | null
  /** Primary category decided by the source itself (e.g. Mart "Mostra"). */
  categoryHint?: CategoryId
  /** Extra text used only for tag matching (typologies, topics, German title…). */
  tagText?: string
  /** An adapter that already folded several dates into this record (start = the next one). Default 1. */
  occurrences?: number
  /** Their start instants, when it did. */
  dates?: string[]
  /** The source says the event is called off (the pipeline also reads titles and texts, cancelled.ts). */
  cancelled?: true
  /** Dates not confirmed by the organiser (spot.json `verified: false`); published as `datesTentative`. */
  datesTentative?: true
}

export interface FetchResult {
  status: number
  /** Final URL after redirects. */
  url: string
  text: string
}

export interface AdapterContext {
  /** Polite GET: robots.txt, per-host delay, timeout, per-source request cap. Throws on non-2xx. */
  fetchText(url: string): Promise<FetchResult>
  fetchJson<T = unknown>(url: string): Promise<T>
  /** Polite POST of a JSON body, JSON answer (same robots/delay/cap rules). For POST-only APIs. */
  postJson<T = unknown>(url: string, body: unknown): Promise<T>
  /** Polite POST of a urlencoded form (jQuery `$.post` backends), JSON answer. */
  postForm<T = unknown>(url: string, body: Record<string, string>): Promise<T>
  /** Why the rest of the source was given up (a site that keeps timing out), or null: its run is then a failure. */
  stopped?(): string | null
  /** Crawl time (ms since epoch) and the window adapters should ask their source for. */
  now: number
  horizonDays: number
}

export interface Adapter {
  id: string
  name: string
  /** Used when neither the source nor the tag rules decide a category. */
  defaultCategory: CategoryId
  /** A run with 0 events is a success (e.g. a stale calendar), not a failure. */
  mayBeEmpty?: boolean
  /** How far ahead to keep events (default HORIZON_DAYS, 90). Hand-curated sources set more. */
  horizonDays?: number
  /** Per-run cap on source requests (default 60). */
  maxRequests?: number
  /** Area for towns the city map in areas.ts does not know (default 'trentino'). */
  area?: AreaId
  /** Coverage ring (default 'home'); 'near' keeps only NEAR_INTERESTS events. */
  ring?: Ring
  /** Tags a 'near' source keeps instead of NEAR_INTERESTS (a far town where only a few interests are worth the trip). */
  ringInterests?: readonly TagId[]
  /**
   * Category for a folded series of LONG_SERIES (10)+ dates that the keywords
   * leave `other` (Open Data Hub sells exhibitions as daily tickets).
   */
  longSeriesCategory?: CategoryId
  run(ctx: AdapterContext): Promise<RawEvent[]>
}

export interface SourceStatus {
  id: string
  name: string
  ok: boolean
  count: number
  error?: string
  lastSuccess: string | null
  /** Events of the last successful fetch that returned more than 0 (health check, health.ts). Optional, additive (2026-10-08). */
  lastNonZero?: number
  /** UTC ISO time of the first fetch, after a non-zero one, that returned 0 events; absent while the source delivers. Optional, additive (2026-10-08). */
  zeroSince?: string
  /** The source lost most of its events between two runs: how many it had and since when (health.ts dropTracking). Optional, additive (2026-12-30). */
  drop?: { from: number; since: string }
}

export interface EventsFile {
  schemaVersion: 1
  generatedAt: string
  sources: SourceStatus[]
  events: Event[]
  /** Event id → crawl time (ms) of a page with no usable og:image; not retried for a week (ogimage.ts). Optional, additive. */
  ogMisses?: Record<string, number>
}

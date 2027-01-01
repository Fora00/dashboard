// Pure post-processing shared by fresh and carried-over events: window,
// series folding, ids/tags, cross-source dedup, `ongoing`, sorting.
import type { Adapter, Event, RawEvent } from './types.ts'
import type { DropRule, TagId } from './tags.ts'
import { CATEGORIES, classify, cycleOf, dropRule, finishTags, sortTags } from './tags.ts'
import { withSubcategory } from './subcategories.ts'
import { areaFor, closerRing, keepForRing } from './areas.ts'
import { DAY, addDays, dateToIso } from './time.ts'
import { saysCancelled, withoutCancelled } from './cancelled.ts'
import { currentTags } from '../../src/projects/events/shared/vocabulary.ts'
import { absUrl, clip, htmlToBlocks, normalize, snippet, stableId } from './text.ts'

/** How far ahead events are kept (owner: nothing beyond 3 months, 2026-10-03), unless the adapter says otherwise. */
export const HORIZON_DAYS = 90
const GRACE_MS = DAY
/** A series with more dates than this inside the window becomes one span record. */
export const MAX_OCCURRENCES = 8

/**
 * Instant after which the event is over: allDay → midnight after the last
 * day; timed → end, or start when there is no end.
 */
export function effectiveEnd(e: Pick<Event, 'start' | 'end' | 'allDay'>): number {
  if (e.allDay) return Date.parse(dateToIso(addDays((e.end ?? e.start).slice(0, 10), 1)))
  return Date.parse(e.end ?? e.start)
}

export function inWindow(e: Pick<Event, 'start' | 'end' | 'allDay'>, now: number, horizonDays = HORIZON_DAYS): boolean {
  return effectiveEnd(e) >= now - GRACE_MS && Date.parse(e.start) <= now + horizonDays * DAY
}

export function isOngoing(e: Pick<Event, 'start' | 'end' | 'allDay'>, now: number): boolean {
  return Date.parse(e.start) <= now && effectiveEnd(e) > now
}

/**
 * Midnight is not a time: a record from 00:00 to nothing, 00:00 or 23:59 is
 * all-day (OpenPA and WordPress calendars store dates that way). An end at the
 * very next midnight closes that one day; a later one is the last day, as the
 * sources that do this mean it.
 */
export function midnightAllDay<T extends Pick<Event, 'start' | 'end' | 'allDay'>>(e: T): T {
  if (e.allDay || e.start.slice(11, 16) !== '00:00') return e
  const endTime = e.end?.slice(11, 16)
  if (endTime !== undefined && endTime !== '00:00' && endTime !== '23:59') return e
  const first = e.start.slice(0, 10)
  let last = (e.end ?? e.start).slice(0, 10)
  if (endTime === '00:00' && last === addDays(first, 1)) last = first
  return { ...e, allDay: true, end: dateToIso(last) }
}

/** Fold series with more than MAX_OCCURRENCES dates into one all-day span. */
function foldSeries(raws: RawEvent[]): (RawEvent & { occurrences: number })[] {
  const groups = new Map<string, RawEvent[]>()
  const out: (RawEvent & { occurrences: number })[] = []
  for (const r of raws) {
    if (!r.seriesKey) {
      out.push({ ...r, occurrences: r.occurrences ?? 1 })
      continue
    }
    const g = groups.get(r.seriesKey)
    if (g) g.push(r)
    else groups.set(r.seriesKey, [r])
  }
  for (const [key, g] of groups) {
    if (g.length <= MAX_OCCURRENCES) {
      for (const r of g) out.push({ ...r, occurrences: 1 })
      continue
    }
    g.sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    // The dates called off are not dates of the series (all of them: the series is off).
    const held = g.filter((r) => !r.cancelled)
    const kept = held.length ? held : g
    const first = kept[0] as RawEvent
    const lastDay = kept.reduce(
      (max, r) => {
        const d = (r.end ?? r.start).slice(0, 10)
        return d > max ? d : max
      },
      first.start.slice(0, 10),
    )
    out.push({
      ...first,
      nativeId: `series:${key}`,
      start: dateToIso(first.start.slice(0, 10)),
      end: dateToIso(lastDay),
      allDay: true,
      occurrences: kept.length,
      dates: [...new Set(kept.map((r) => r.start))],
    })
  }
  return out
}

/** Not a DROP RULE: a record whose `url` is not an absolute http(s) URL. */
export const INVALID_URL = 'invalid-url'

/** Events dropped by DROP RULES (tags.ts) or for an invalid url, per reason: logged in the crawl summary. */
export type DropCounts = Map<DropRule | typeof INVALID_URL, number>

function countDrop(drops: DropCounts | undefined, rule: DropRule | typeof INVALID_URL): void {
  drops?.set(rule, (drops.get(rule) ?? 0) + 1)
}

/** A folded series with at least this many dates may take the adapter's `longSeriesCategory`. */
export const LONG_SERIES = 10

/**
 * Adapter output → published events (window applied, ids and tags derived,
 * DROP RULES applied and counted in `drops`).
 */
export function toEvents(
  adapter: Adapter,
  raws: RawEvent[],
  now: number,
  fetchedAt: string,
  drops?: DropCounts,
): Event[] {
  const seen = new Set<string>()
  const events: Event[] = []
  const ring = adapter.ring ?? 'home'
  // Some sources publish an end before the start (seen on bibcom and mart):
  // drop that end rather than emit a backwards range.
  const sane = raws
    .map((r) => (r.end && Date.parse(r.end) < Date.parse(r.start) ? { ...r, end: null } : r))
    .map(midnightAllDay)
    .map((r) =>
      saysCancelled(r.title, htmlToBlocks(r.summary || r.description)) ? { ...r, cancelled: true as const } : r,
    )
  for (const r of foldSeries(sane.filter((r) => r.title && inWindow(r, now, adapter.horizonDays)))) {
    const id = stableId(adapter.id, r.nativeId)
    if (seen.has(id)) continue
    seen.add(id)
    // Links and images must be absolute https (http is upgraded); a relative
    // or javascript:/data: url drops the record, a bad image just goes. The
    // url is its own base, so a relative one has no valid base and fails.
    const url = absUrl(r.url, r.url?.trim() ?? '')
    if (!url) {
      countDrop(drops, INVALID_URL)
      continue
    }
    const description = clip(htmlToBlocks(r.description))
    const summary = snippet(htmlToBlocks(r.summary || description).replace(/\s+/g, ' '))
    const text = { title: r.title, summary, description, tagText: r.tagText ?? null }
    let { category, tags } = classify(r.categoryHint, adapter.defaultCategory, text)
    const dropped = dropRule(text, category)
    if (dropped) {
      countDrop(drops, dropped)
      continue
    }
    // A long series nothing else classified (Open Data Hub: exhibitions sold
    // as daily tickets) takes the adapter's fallback.
    if (category === 'other' && adapter.longSeriesCategory && r.occurrences >= LONG_SERIES) {
      category = adapter.longSeriesCategory
      tags = finishTags(category, tags, tags.includes('kids'))
    }
    // A run of meetings with a start and an end ("8 incontri"): tag `cycle`.
    const cycle = tags.includes('kids') ? null : cycleOf(text, category)
    if (cycle) tags = sortTags([...tags, 'cycle'])
    // Ring 2 sources: interests only (NEAR_INTERESTS), never kids.
    if (!keepForRing(ring, tags, adapter.ringInterests)) continue
    const city = r.city.trim() || 'Trentino'
    const event: Event = {
      id,
      title: r.title.replace(/\s+/g, ' ').trim(),
      start: r.start,
      end: r.end,
      allDay: r.allDay,
      ongoing: isOngoing(r, now),
      venue: r.venue?.replace(/\s+/g, ' ').trim() || null,
      city,
      area: areaFor(city, adapter.area ?? 'trentino'),
      ring,
      url,
      source: adapter.id,
      sources: [adapter.id],
      category,
      tags,
      description,
      summary,
      image: absUrl(r.image, url),
      occurrences: r.occurrences,
      ...(r.dates && r.dates.length > 1 ? { dates: r.dates } : {}),
      ...(r.cancelled ? { cancelled: true as const } : {}),
      fetchedAt,
      ...(r.datesTentative ? { datesTentative: true as const } : {}),
      ...(cycle?.meetings ? { meetings: cycle.meetings } : {}),
    }
    events.push(withSubcategory(event))
  }
  return events
}

/**
 * Same showing: timed events key on the exact start instant (17:00 and 21:00
 * of one show stay two events), all-day ones on the local start day.
 */
function dedupKey(e: Event): string {
  const when = e.allDay ? e.start.slice(0, 10) : String(Date.parse(e.start))
  return `${normalize(withoutCancelled(e.title))}|${when}|${normalize(e.city)}`
}

/** Title + local day + city: used to fold an all-day record into the one timed showing of that day. */
function dayKey(e: Event): string {
  return `${normalize(withoutCancelled(e.title))}|${e.start.slice(0, 10)}|${normalize(e.city)}`
}

function richness(e: Event): number {
  return (
    (e.end ? 1 : 0) +
    (e.venue ? 1 : 0) +
    (e.image ? 1 : 0) +
    (e.allDay ? 0 : 1) +
    Math.min(e.description.length, 600) / 200
  )
}

/**
 * Of two titles that normalise alike, the one in natural case: it has
 * lowercase letters and fewer capitals ("Il segreto di Francesco" over
 * "Il Segreto di Francesco" over "IL SEGRETO DI FRANCESCO"). Ties keep `a`.
 */
function naturalTitle(a: string, b: string): string {
  const score = (t: string) => (/\p{Ll}/u.test(t) ? (t.match(/\p{Lu}/gu)?.length ?? 0) : Infinity)
  return score(b) < score(a) ? b : a
}

/**
 * Events carried over from an older events.json (before `area`/`ring`
 * existed) get them from their adapter; a `near` source's old events are
 * re-filtered by its interests and every carried event by DROP RULES. Renamed
 * tags take today's id and midnight is all-day, as for fresh events.
 */
export function withPlace(adapter: Adapter, events: Event[], drops?: DropCounts): Event[] {
  const ring = adapter.ring ?? 'home'
  return events
    .filter((e) => keepForRing(ring, e.tags ?? [], adapter.ringInterests))
    .filter((e) => {
      // Records from before a drop rule existed are dropped the same way.
      const rule = dropRule({ title: e.title ?? '', summary: e.summary }, e.category)
      if (rule) countDrop(drops, rule)
      return !rule
    })
    .map((e) => midnightAllDay({ ...e, tags: [...currentTags(e.tags ?? [])] }))
    .map((e) => ({ ...e, area: e.area ?? areaFor(e.city ?? '', adapter.area ?? 'trentino'), ring: e.ring ?? ring }))
}

/** Two records of one event → the richer one (or `a` when told), its gaps filled from the other. */
function merge(a: Event, b: Event, keepFirst = false): Event {
  const [keep, drop] = !keepFirst && richness(b) > richness(a) ? [b, a] : [a, b]
  const kids = keep.tags.includes('kids') || drop.tags.includes('kids')
  const merged: TagId[] = [...keep.tags, ...drop.tags].filter(
    (t) => t !== 'kids' && t !== 'other' && !(kids && t === 'creative'),
  )
  let category = keep.category === 'other' ? drop.category : keep.category
  if (kids && category === 'creative') category = CATEGORIES.find((c) => merged.includes(c.id))?.id ?? 'other'
  return {
    ...keep,
    title: normalize(keep.title) === normalize(drop.title) ? naturalTitle(keep.title, drop.title) : keep.title,
    // Fill what the kept record lacks from the duplicate.
    end: keep.end ?? (keep.allDay === drop.allDay ? drop.end : null),
    venue: keep.venue ?? drop.venue,
    image: keep.image ?? drop.image,
    description: keep.description || drop.description,
    summary: keep.summary || drop.summary,
    category,
    tags: finishTags(category, merged, kids),
    sources: [...new Set([...keep.sources, ...drop.sources])].sort(),
    ring: closerRing(keep.ring, drop.ring),
    // One source knowing it is enough.
    ...(keep.cancelled || drop.cancelled ? { cancelled: true as const } : {}),
  }
}

/**
 * Second, narrow pass: timed events at the SAME instant in the same city,
 * from different sources, where one normalised title (3+ words) is a word
 * prefix of the other — "Il segreto di Francesco" (Trentino Cultura) and
 * "Il segreto di Francesco. Lo spirito del Santo di Assisi, oggi" (Rovereto).
 */
function mergeSubtitled(events: Event[]): Event[] {
  const groups = new Map<string, Event[]>()
  const out: Event[] = []
  for (const e of events) {
    if (e.allDay) {
      out.push(e)
      continue
    }
    const key = `${Date.parse(e.start)}|${normalize(e.city)}`
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  for (const group of groups.values()) {
    // Shortest title first, so each longer one folds into its prefix.
    const rest = group.sort((a, b) => normalize(a.title).length - normalize(b.title).length)
    const kept: Event[] = []
    for (const e of rest) {
      const t = normalize(e.title)
      const i = kept.findIndex((k) => {
        const p = normalize(k.title)
        return p.split(' ').length >= 3 && t.startsWith(`${p} `) && !k.sources.some((s) => e.sources.includes(s))
      })
      if (i < 0) kept.push(e)
      else kept[i] = merge(kept[i] as Event, e)
    }
    out.push(...kept)
  }
  return out
}

/** A title cut at its first separator ("Core. Subtitle", "Core - Subtitle", "Core: Subtitle"), both parts normalised. */
export function titleParts(title: string): { core: string; rest: string } {
  const m = /\s[-–—]\s|[.:|]\s/.exec(title)
  if (!m) return { core: normalize(title), rest: '' }
  return { core: normalize(title.slice(0, m.index)), rest: normalize(title.slice(m.index + m[0].length)) }
}

/** The shorter subtitle's words are all in the longer one (or it is empty). */
function subtitlesAgree(a: string, b: string): boolean {
  const [small, big] = a.length <= b.length ? [a, b] : [b, a]
  if (!small) return true
  const words = new Set(big.split(' '))
  return small.split(' ').every((w) => words.has(w))
}

/**
 * Same showing for the core pass (the day already matches): both timed → same
 * instant; both all-day → both must carry a subtitle (a bare title against a
 * subtitled one may be two different things on a long-running exhibition);
 * one of each → fine.
 */
function sameShowing(a: Event, b: Event): boolean {
  if (!a.allDay && !b.allDay) return Date.parse(a.start) === Date.parse(b.start)
  if (a.allDay && b.allDay) return titleParts(a.title).rest !== '' && titleParts(b.title).rest !== ''
  return true
}

/**
 * Third, narrow pass: the same event titled slightly differently by two
 * sources. Merges only when the title core (the part before the first
 * ". ", " - ", ": " or " | ", at least 3 words) is equal, the local start day
 * and the city are equal, the sources differ, the subtitles do not
 * contradict each other, and each record has exactly one such partner (two
 * showings on the day → nothing is merged). Never across days or cities.
 */
function mergeCore(events: Event[]): Event[] {
  const groups = new Map<string, Event[]>()
  for (const e of events) {
    const { core } = titleParts(e.title)
    if (core.split(' ').length < 3) continue
    const key = `${core}|${e.start.slice(0, 10)}|${normalize(e.city)}`
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  const gone = new Set<Event>()
  const replaced = new Map<Event, Event>()
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const partners = (e: Event) =>
      group.filter(
        (o) =>
          o !== e &&
          !o.sources.some((s) => e.sources.includes(s)) &&
          sameShowing(e, o) &&
          subtitlesAgree(titleParts(e.title).rest, titleParts(o.title).rest),
      )
    for (const e of group) {
      if (gone.has(e)) continue
      const p = partners(e)
      const other = p[0]
      if (p.length !== 1 || !other || gone.has(other) || partners(other).length !== 1) continue
      replaced.set(e, merge(e, other))
      gone.add(other)
    }
  }
  return events.filter((e) => !gone.has(e)).map((e) => replaced.get(e) ?? e)
}

/** Venue words too common to tell two places apart. */
const PLAIN_VENUE = new Set(['teatro', 'teatri', 'biblioteca', 'sala', 'museo', 'palazzo', 'centro', 'comunale'])

/** The two venues share a telling word ("Teatro Zandonai" / "Teatro comunale Riccardo Zandonai"). */
function sameVenue(a: Event, b: Event): boolean {
  const words = (e: Event) =>
    normalize(e.venue ?? '')
      .split(' ')
      .filter((w) => w.length > 3 && !PLAIN_VENUE.has(w) && w !== normalize(e.city))
  const other = new Set(words(b))
  return words(a).some((w) => other.has(w))
}

/** The pieces of a title between its separators, plus all that follows the first one; normalised. */
function titlePieces(title: string): string[] {
  return [...title.split(/\s[-–—|]\s|[.:!?]\s/), title.replace(/^.*?\s[-–—|]\s/, '')].map(normalize)
}

/**
 * Same event, one title bare and the other with something around it, at the
 * same venue: timed at the same instant, "Asteroide" / "Stagione danza
 * 2026-2027 | Asteroide"; or a theatre run without times, "Antigone", and a
 * night of it, "Antigone di Alan Lucien Øyen".
 */
function sameNamed(a: Event, b: Event): boolean {
  if (a.sources.some((s) => b.sources.includes(s)) || !sameVenue(a, b)) return false
  const [ta, tb] = [normalize(a.title), normalize(b.title)]
  if (!a.allDay && !b.allDay) {
    return (
      Date.parse(a.start) === Date.parse(b.start) &&
      (titlePieces(a.title).includes(tb) || titlePieces(b.title).includes(ta))
    )
  }
  if (a.allDay === b.allDay || a.category !== 'theatre' || b.category !== 'theatre') return false
  const [run, night] = a.allDay ? [a, b] : [b, a]
  return `${normalize(night.title)} `.startsWith(`${normalize(run.title)} `)
}

/** Every day of an all-day run has its own showing among `events`, so folding the run loses none. */
function everyDayShown(run: Event, events: Event[]): boolean {
  const last = (run.end ?? run.start).slice(0, 10)
  const shown = new Set(events.filter((e) => !e.allDay && sameNamed(run, e)).map((e) => e.start.slice(0, 10)))
  for (let day = run.start.slice(0, 10); day <= last; day = addDays(day, 1)) if (!shown.has(day)) return false
  return true
}

/**
 * Last pass: `sameNamed` pairs of one city and day. The shorter title stays
 * (the season or the cast is in the text). An all-day run folds only into the
 * one showing of its first day, which knows its time, and only when each of its
 * other days has a showing too.
 */
function mergeNamed(events: Event[]): Event[] {
  const groups = new Map<string, Event[]>()
  for (const e of events) {
    const key = `${e.start.slice(0, 10)}|${normalize(e.city)}`
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  const out: Event[] = []
  for (const group of groups.values()) {
    const kept: Event[] = []
    // Timed first, so a run meets the showings already merged.
    for (const e of group.sort((a, b) => Number(a.allDay) - Number(b.allDay))) {
      const same = kept.filter((k) => sameNamed(k, e))
      const k = same[0]
      if (!k || (e.allDay && (same.length > 1 || !everyDayShown(e, events)))) {
        kept.push(e)
        continue
      }
      const title = normalize(e.title).length < normalize(k.title).length ? e.title : k.title
      kept[kept.indexOf(k)] = { ...merge(k, e, e.allDay && !k.allDay), title }
    }
    out.push(...kept)
  }
  return out
}

export function dedup(events: Event[]): Event[] {
  const byKey = new Map<string, Event>()
  for (const e of events) {
    const key = dedupKey(e)
    const prev = byKey.get(key)
    byKey.set(key, prev ? merge(prev, e) : e)
  }
  // An all-day record of a show that one source lists with its time: merge it
  // into the timed one only when that day has exactly one showing (with two,
  // which one it is cannot be told).
  const timedByDay = new Map<string, string[]>()
  for (const [key, e] of byKey) {
    if (!e.allDay) timedByDay.set(dayKey(e), [...(timedByDay.get(dayKey(e)) ?? []), key])
  }
  for (const [key, e] of [...byKey]) {
    if (!e.allDay) continue
    const timed = timedByDay.get(dayKey(e))
    if (timed?.length !== 1) continue
    const target = timed[0] as string
    byKey.set(target, merge(byKey.get(target) as Event, e))
    byKey.delete(key)
  }
  // After every merge: a kept record may have changed category, and records
  // carried over from an older events.json have no subcategory yet.
  return mergeNamed(mergeCore(mergeSubtitled([...byKey.values()]))).map(withSubcategory)
}

export function sortEvents(events: Event[]): Event[] {
  return events.sort(
    (a, b) =>
      Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title, 'it') || a.id.localeCompare(b.id),
  )
}

/**
 * Stamps `firstSeen` (the crawl time) on ids the previous events.json did not
 * have; an id already published keeps its earlier `firstSeen`, or none when
 * that file predates the field (such events are never "new"). With no
 * previous file (first run, or it could not be loaded) nothing is stamped:
 * everything would otherwise look new.
 */
export function stampFirstSeen(
  events: Event[],
  previous: readonly Pick<Event, 'id' | 'firstSeen'>[] | null,
  generatedAt: string,
): Event[] {
  if (!previous) return events
  const before = new Map(previous.map((e) => [e.id, e.firstSeen]))
  return events.map((e) => {
    const known = e.firstSeen ?? before.get(e.id)
    if (known) return { ...e, firstSeen: known }
    return before.has(e.id) ? e : { ...e, firstSeen: generatedAt }
  })
}

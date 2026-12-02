import type { LifeAttentionKey, LifeEngineKey, LifeEngineWeek, LifeEntry, LifeWeek } from '../../../lib/db'
import {
  ATTENTION_KEYS,
  addDays,
  attentionSegments,
  engineHistoryByWeek,
  monthOf,
  summarizeWeek,
  weekAttention,
  type AttentionSegment,
  type AttentionSource,
} from '../model'

// The Life timeline (LF1): months as sections, newest first, each with its
// lead engine and its weeks inside (newest first), one compact row per week.
// Pure: no React, no Dexie. A week belongs to the month of its Monday (the
// same rule as the month review). Every Monday from the first stored week (a
// plan or an engine history row) up to the current one is listed, so a gap
// shows as a week with no data ("—"). Engines follow attentionView's
// precedence: the plan's `engines`, else the history row's `work` (EA1b).
// Each month also carries its attention (LF2, what the Month page's
// "Attenzione" card showed): the mean share per engine over its weeks.

export interface TimelineWeek {
  /** Monday, 'YYYY-MM-DD'. */
  week: string
  /** The stored week, or null when the week has no plan. */
  row: LifeWeek | null
  /** Engine shares as bar segments (attentionView's), [] without engines. */
  segments: AttentionSegment[]
  hasEngines: boolean
  /** Where the shares come from: the plan or the engine history; null without engines. */
  source: AttentionSource | null
  /** Focus done / planned (cancelled left out); null without a plan or with no focus. */
  focus: { done: number; total: number } | null
  lens: LifeEngineKey | null
}

export interface TimelineMonth {
  /** 'YYYY-MM'. */
  month: string
  lead: LifeEngineKey | null
  /** Newest first; empty for a month that only has a lead so far. */
  weeks: TimelineWeek[]
  /** The month's attention: mean share per engine over its weeks with engines; null with none. */
  attention: MonthAttention | null
}

export interface MonthAttention {
  segments: AttentionSegment[]
  /** How many of the month's weeks had engines. */
  weeks: number
}

export interface TimelineInput {
  weeks: readonly LifeWeek[]
  entries: readonly LifeEntry[]
  /** Lead engine per 'YYYY-MM' (db.lifeEngines rows with lead). */
  leads: ReadonlyMap<string, LifeEngineKey>
  /** Engine history rows (db.lifeEngineWeeks): the bars of weeks without a plan's engines. */
  history?: readonly LifeEngineWeek[]
  /** Monday of the current week: the list runs up to it (or to a later stored week). */
  currentWeek: string
}

/** Every Monday from `first` to `last`, both included (both Mondays). */
function mondaysBetween(first: string, last: string): string[] {
  const out: string[] = []
  for (let d = first; d <= last; d = addDays(d, 7)) out.push(d)
  return out
}

function timelineWeek(
  week: string,
  row: LifeWeek | null,
  entries: readonly LifeEntry[],
  history: LifeEngineWeek | null,
): TimelineWeek {
  const a = weekAttention(row, history)
  const summary = row ? summarizeWeek(row.plan, entries) : null
  return {
    week,
    row,
    segments: attentionSegments(row, history),
    hasEngines: a !== null,
    source: a?.source ?? null,
    focus: summary && summary.focusTotal > 0 ? { done: summary.focusDone.size, total: summary.focusTotal } : null,
    lens: a?.engines.lens ?? null,
  }
}

/** Mean share per engine over the weeks with engines (a missing engine counts
 *  0 in a week that has engines), rounded; widths as in attentionSegments. */
export function monthAttention(weeks: readonly TimelineWeek[]): MonthAttention | null {
  const withEngines = weeks.filter((w) => w.hasEngines)
  if (withEngines.length === 0) return null
  const sums = new Map<LifeAttentionKey, number>()
  for (const w of withEngines) for (const s of w.segments) sums.set(s.key, (sums.get(s.key) ?? 0) + s.share)
  const shares = ATTENTION_KEYS.flatMap((key) => {
    const share = Math.round((sums.get(key) ?? 0) / withEngines.length)
    return share > 0 ? [{ key, share }] : []
  })
  const total = Math.max(
    shares.reduce((a, s) => a + s.share, 0),
    100,
  )
  return { segments: shares.map((s) => ({ ...s, width: (s.share / total) * 100 })), weeks: withEngines.length }
}

export function buildTimeline({ weeks, entries, leads, currentWeek, history = [] }: TimelineInput): TimelineMonth[] {
  const byWeek = new Map(weeks.map((w) => [w.week, w]))
  const historyByWeek = engineHistoryByWeek(history)
  const entriesByWeek = new Map<string, LifeEntry[]>()
  for (const e of entries) {
    const list = entriesByWeek.get(e.week)
    if (list) list.push(e)
    else entriesByWeek.set(e.week, [e])
  }

  const stored = [...new Set([...byWeek.keys(), ...historyByWeek.keys()])].sort()
  const mondays = new Set<string>()
  if (stored.length > 0) {
    const first = stored[0]!
    const last = stored[stored.length - 1]! > currentWeek ? stored[stored.length - 1]! : currentWeek
    // Stored keys are Mondays (validated on import); a stray one still shows.
    for (const d of mondaysBetween(first, last)) mondays.add(d)
    for (const d of stored) mondays.add(d)
  }

  const months = new Map<string, TimelineWeek[]>()
  for (const week of [...mondays].sort().reverse()) {
    const month = monthOf(week)
    const list = months.get(month) ?? []
    list.push(
      timelineWeek(week, byWeek.get(week) ?? null, entriesByWeek.get(week) ?? [], historyByWeek.get(week) ?? null),
    )
    months.set(month, list)
  }
  for (const month of leads.keys()) if (!months.has(month)) months.set(month, [])

  return [...months.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, list]) => ({ month, lead: leads.get(month) ?? null, weeks: list, attention: monthAttention(list) }))
}

const MONTHS_IT = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
]

/** '2026-11' → 'Novembre 2026'. */
export function monthLabelIt(month: string): string {
  return `${MONTHS_IT[Number(month.slice(5, 7)) - 1] ?? month} ${month.slice(0, 4)}`
}

/** '2026-11-30' → '30 nov'. */
export function dayLabelIt(day: string): string {
  return `${Number(day.slice(8, 10))} ${(MONTHS_IT[Number(day.slice(5, 7)) - 1] ?? '').slice(0, 3).toLowerCase()}`
}

/** '2026-11-30' → '30 nov – 6 dic'. */
export function weekRangeIt(week: string): string {
  return `${dayLabelIt(week)} – ${dayLabelIt(addDays(week, 6))}`
}

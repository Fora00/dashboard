import type { LifeDayFocus, LifeEntry, LifeFocusEntry, LifeWeek } from '../../../lib/db'
import { deflateParam, inflateParam } from '../../../lib/deflateLink.ts'
import { LIFE_CAPS } from './constants.ts'
import { entryId } from './entries.ts'

// Things → Life: the Oggi lines and the week's ⭐ (focus) whose to-do was
// completed or cancelled in Things. ~/life/_sync/things-ticks.py pairs them on the Mac and writes
//
//   ~/life/_sync/things-ticks/dashboard.json
//     {"version":1,"rows":[{"id":"YYYY-MM-DD:slot","title":"…","state":"done"|"cancelled"}]}
//     a ⭐ has the id of its entry instead: "YYYY-MM-DD:focus:<focus id>" (the week's Monday)
//
// scripts/life-ticks-link.ts sends it as `#/import?ticks=<d>` (d =
// base64url(deflate-raw(JSON))) and the hub applies it when he taps Importa.
// Rules: a line or ⭐ is touched only if the device still has that id with that
// same title and it is still open. Nothing is ever added, reopened, renamed or
// deleted. Pure: no React, no Dexie, loadable by plain node.

export type TickState = 'done' | 'cancelled'

export interface Tick {
  id: string
  title: string
  state: TickState
}

/** Longest `d` the hub accepts for a ticks link. */
export const TICKS_LINK_MAX_PARAM = 20_000
/** Uncompressed JSON cap of one link. */
const MAX_JSON_CHARS = 200_000
/** Most lines one link carries (two weeks of full days, ⭐ included). */
export const MAX_TICKS = 300

const ID_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]):(\d{1,2}|focus:[A-Za-z0-9_.-]{1,40})$/
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export type TicksResult = { ok: true; ticks: Tick[] } | { ok: false; errors: string[] }

/** Validate the file (and the link, which carries the same JSON). */
export function parseTicksJson(text: string): TicksResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The ticks are not JSON'] }
  }
  if (!isObj(raw) || raw.version !== 1) return { ok: false, errors: ['Unknown ticks format (expected version 1)'] }
  if (!Array.isArray(raw.rows)) return { ok: false, errors: ['rows must be an array'] }
  if (raw.rows.length > MAX_TICKS) return { ok: false, errors: [`Too many lines (max ${MAX_TICKS})`] }
  const errors: string[] = []
  const seen = new Set<string>()
  const ticks: Tick[] = []
  raw.rows.forEach((r: unknown, i: number) => {
    const { id, title, state } = isObj(r) ? r : {}
    if (typeof id !== 'string' || !ID_RE.test(id))
      errors.push(`rows[${i}].id must be YYYY-MM-DD:slot or YYYY-MM-DD:focus:id`)
    else if (seen.has(id)) errors.push(`rows[${i}].id appears twice`)
    else if (typeof title !== 'string' || !title || title.length > LIFE_CAPS.dayFocusTitle)
      errors.push(`rows[${i}].title must be 1-${LIFE_CAPS.dayFocusTitle} characters`)
    else if (state !== 'done' && state !== 'cancelled') errors.push(`rows[${i}].state must be done or cancelled`)
    else {
      seen.add(id)
      ticks.push({ id, title, state })
    }
  })
  return errors.length ? { ok: false, errors } : { ok: true, ticks }
}

export async function encodeTicksParam(ticks: readonly Tick[]): Promise<string> {
  return deflateParam(JSON.stringify({ version: 1, rows: ticks }))
}

/** Decode a `d` parameter back to validated ticks. Never writes anything. */
export async function decodeTicksParam(d: string): Promise<TicksResult> {
  const r = await inflateParam(d, MAX_JSON_CHARS)
  return r.ok ? parseTicksJson(r.text) : r
}

/** What is on the device: the Oggi lines, the weeks and their log. */
export interface TicksStored {
  lines: readonly LifeDayFocus[]
  weeks: readonly LifeWeek[]
  entries: readonly LifeEntry[]
}

export interface TicksPlan {
  /** The lines to write, as they will be stored. */
  upserts: LifeDayFocus[]
  /** The week's ⭐ to write: the entry as it will be stored, and its title. */
  stars: { title: string; entry: LifeFocusEntry }[]
  /** Ticks left out: the line is gone, renamed, or already ticked here. */
  skipped: number
}

/** What applying the ticks writes on this device. `today` = the local day the ⭐ are logged on. */
export function planTicks(ticks: readonly Tick[], stored: TicksStored, now: number, today: string): TicksPlan {
  const lines = new Map(stored.lines.map((r) => [r.id, r]))
  const entries = new Map(stored.entries.map((e) => [e.id, e]))
  const focus = new Map(
    stored.weeks.flatMap((w) => w.plan.focus.map((f) => [entryId(w.week, 'focus', f.id), { week: w.week, ...f }])),
  )
  const upserts: LifeDayFocus[] = []
  const stars: TicksPlan['stars'] = []
  for (const t of ticks) {
    const star = focus.get(t.id)
    if (star) {
      const prev = entries.get(t.id)
      if (star.title !== t.title || (prev?.kind === 'focus' && (prev.value.done || prev.value.cancelled))) continue
      stars.push({
        title: star.title,
        entry: {
          id: t.id,
          week: star.week,
          kind: 'focus',
          ref: star.id,
          day: today,
          value: t.state === 'done' ? { done: true } : { done: false, cancelled: true },
          createdAt: prev?.createdAt ?? now,
          updatedAt: now,
        },
      })
      continue
    }
    const row = lines.get(t.id)
    if (!row || row.title !== t.title || row.done || row.cancelled) continue
    upserts.push(
      t.state === 'done'
        ? { ...row, done: true, updatedAt: now }
        : { ...row, cancelled: true, done: false, updatedAt: now },
    )
  }
  return { upserts, stars, skipped: ticks.length - upserts.length - stars.length }
}

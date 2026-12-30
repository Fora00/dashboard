import type { LifeDayFocus } from '../../../lib/db'
import { deflateParam, inflateParam } from '../../../lib/deflateLink.ts'
import { LIFE_CAPS } from './constants.ts'

// Things → Oggi: the Oggi lines whose to-do was completed or cancelled in
// Things. ~/life/_sync/things-ticks.py pairs them on the Mac and writes
//
//   ~/life/_sync/things-ticks/dashboard.json
//     {"version":1,"rows":[{"id":"YYYY-MM-DD:slot","title":"…","state":"done"|"cancelled"}]}
//
// scripts/life-ticks-link.ts sends it as `#/import?ticks=<d>` (d =
// base64url(deflate-raw(JSON))) and the hub applies it when he taps Importa.
// Rules: a line is touched only if the device still has that id with that same
// title and it is still open. Nothing is ever added, reopened, renamed or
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
/** Most lines one link carries (two weeks of full days). */
export const MAX_TICKS = 300

const ID_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]):\d{1,2}$/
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
    if (typeof id !== 'string' || !ID_RE.test(id)) errors.push(`rows[${i}].id must be YYYY-MM-DD:slot`)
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

export interface TicksPlan {
  /** The lines to write, as they will be stored. */
  upserts: LifeDayFocus[]
  /** Ticks left out: the line is gone, renamed, or already ticked here. */
  skipped: number
}

/** What applying the ticks writes on this device's lines. */
export function planTicks(ticks: readonly Tick[], stored: readonly LifeDayFocus[], now: number): TicksPlan {
  const byId = new Map(stored.map((r) => [r.id, r]))
  const upserts: LifeDayFocus[] = []
  for (const t of ticks) {
    const row = byId.get(t.id)
    if (!row || row.title !== t.title || row.done || row.cancelled) continue
    upserts.push(
      t.state === 'done'
        ? { ...row, done: true, updatedAt: now }
        : { ...row, cancelled: true, done: false, updatedAt: now },
    )
  }
  return { upserts, skipped: ticks.length - upserts.length }
}

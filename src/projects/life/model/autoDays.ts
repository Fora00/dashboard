import type { LifeAutoDay, LifeAutoDayData } from '../../../lib/db'
import { fromBase64Url, toBase64Url } from '../../../lib/base64url.ts'
import { addDays } from '../../../lib/dates.ts'

// Per-day counts for the automatic habits (HB-AUTO2, 14/12/2026). Two files
// made on the Mac by the owner's scripts (the contracts, version 1):
//
//   ~/life/_sync/notion-sessions/dashboard.json
//     {"version":1,"kind":"sessions","today":"YYYY-MM-DD","days":{"YYYY-MM-DD":{"climb":n,"run":n}}}
//     only days with >= 1 session done; a missing sport (or day) = 0.
//   ~/life/_sync/chats-reach/dashboard.json
//     {"version":1,"kind":"reach","today":"YYYY-MM-DD","days":{"YYYY-MM-DD":n}}
//     every day of the window, 0 included; n = people reached; today still growing.
//
// Counts only, never names or text. The link script (scripts/life-auto-link.ts)
// validates them here, merges them by day and sends `#/import?auto-days=<d>`
// (d = base64url(deflate-raw(JSON)), chunked by days like the screen link); the
// hub upserts each day merged per key: a link with only the sessions keeps the
// day's `reach` and the other way round. Nothing is ever deleted. Pure: no
// React, no Dexie, loadable by plain node.

export const AUTO_FILE_VERSION = 1
/** Longest `d` the hub accepts for one auto-days part (same budget as the screen link). */
export const AUTO_LINK_MAX_PARAM = 20_000
/** Uncompressed JSON cap of one link. */
const MAX_JSON_CHARS = 500_000
/** Most days one file or link carries (several years). */
export const MAX_AUTO_DAYS = 4000
/** Most sessions of one sport in a day. */
export const MAX_AUTO_SESSIONS = 20
/** Most people reached in a day. */
export const MAX_AUTO_REACH = 500

/** The keys a day may carry, and their caps. */
const KEYS = { climb: MAX_AUTO_SESSIONS, run: MAX_AUTO_SESSIONS, reach: MAX_AUTO_REACH } as const
type AutoKey = keyof typeof KEYS
const KEY_LIST = Object.keys(KEYS) as AutoKey[]

export interface AutoFileDay {
  date: string
  data: LifeAutoDayData
}

export type AutoSource = 'sessions' | 'reach'

export type AutoFileResult =
  | { ok: true; kind: AutoSource; today: string; days: AutoFileDay[] }
  | { ok: false; errors: string[] }

export type AutoDaysResult = { ok: true; days: AutoFileDay[] } | { ok: false; errors: string[] }

const DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export const isAutoDay = (v: unknown): v is string => typeof v === 'string' && DAY_RE.test(v)
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isCount = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
const byDate = (a: AutoFileDay, b: AutoFileDay) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)

/** Validate one day's counts (only the known keys, each optional). */
export function validateAutoData(v: unknown, path: string, errors: string[]): LifeAutoDayData | null {
  if (!isObj(v)) {
    errors.push(`${path} must be an object`)
    return null
  }
  const before = errors.length
  const out: LifeAutoDayData = {}
  for (const k of Object.keys(v)) {
    if (!(k in KEYS)) {
      errors.push(`${path}: unknown key "${k.slice(0, 20)}"`)
      continue
    }
    const x = v[k]
    if (x === undefined) continue
    if (!isCount(x, KEYS[k as AutoKey])) errors.push(`${path}.${k} must be a whole number 0-${KEYS[k as AutoKey]}`)
    else out[k as AutoKey] = x
  }
  return errors.length > before ? null : out
}

/** Validate one of the two contract files (version 1, `kind` sessions or reach). Days come back sorted. */
export function validateAutoFile(value: unknown): AutoFileResult {
  if (!isObj(value)) return { ok: false, errors: ['The file must be a JSON object'] }
  if (value.version !== AUTO_FILE_VERSION)
    return { ok: false, errors: [`Unknown version ${JSON.stringify(value.version)} (expected ${AUTO_FILE_VERSION})`] }
  const kind = value.kind
  if (kind !== 'sessions' && kind !== 'reach')
    return { ok: false, errors: [`Unknown kind ${JSON.stringify(kind)} (expected "sessions" or "reach")`] }
  const errors: string[] = []
  if (!isAutoDay(value.today)) errors.push('today must be YYYY-MM-DD')
  if (!isObj(value.days)) return { ok: false, errors: [...errors, 'days must be an object'] }
  const keys = Object.keys(value.days)
  if (keys.length > MAX_AUTO_DAYS)
    return { ok: false, errors: [`Too many days: ${keys.length} (max ${MAX_AUTO_DAYS})`] }
  const days: AutoFileDay[] = []
  for (const date of keys) {
    if (!isAutoDay(date)) {
      errors.push(`days: bad day "${String(date).slice(0, 20)}"`)
      continue
    }
    const raw = value.days[date]
    if (kind === 'reach') {
      if (!isCount(raw, MAX_AUTO_REACH)) errors.push(`${date} must be a whole number 0-${MAX_AUTO_REACH}`)
      else days.push({ date, data: { reach: raw } })
      continue
    }
    if (!isObj(raw)) {
      errors.push(`${date} must be an object { climb, run }`)
      continue
    }
    const data: LifeAutoDayData = {}
    for (const sport of ['climb', 'run'] as const) {
      const n = raw[sport] ?? 0
      if (!isCount(n, MAX_AUTO_SESSIONS)) errors.push(`${date}.${sport} must be a whole number 0-${MAX_AUTO_SESSIONS}`)
      else data[sport] = n
    }
    for (const k of Object.keys(raw))
      if (k !== 'climb' && k !== 'run') errors.push(`${date}: unknown sport "${k.slice(0, 20)}"`)
    days.push({ date, data })
  }
  return errors.length
    ? { ok: false, errors }
    : { ok: true, kind, today: value.today as string, days: days.sort(byDate) }
}

export function parseAutoFileJson(text: string): AutoFileResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The file is not JSON'] }
  }
  return validateAutoFile(raw)
}

/** Days of several sources merged by date (later lists win per key), sorted. */
export function mergeAutoDays(...lists: readonly (readonly AutoFileDay[])[]): AutoFileDay[] {
  const out = new Map<string, LifeAutoDayData>()
  for (const list of lists) for (const d of list) out.set(d.date, { ...out.get(d.date), ...d.data })
  return [...out].map(([date, data]) => ({ date, data })).sort(byDate)
}

/**
 * The days of one source to send for `--changed`: the days whose counts differ from the last run's copy,
 * plus today and yesterday (always resent: today still grows, yesterday may arrive late). For the sessions
 * file, where a day without sessions is simply absent, a day that had sessions in the copy and is gone now
 * (a session unticked in Notion) and today / yesterday without sessions are sent as zeros, so the dashboard
 * forgets them. Pure.
 */
export function changedAutoDays(
  kind: AutoSource,
  before: readonly AutoFileDay[],
  after: readonly AutoFileDay[],
  today: string,
): AutoFileDay[] {
  const old = new Map(before.map((d) => [d.date, JSON.stringify(d.data)]))
  const now = new Map(after.map((d) => [d.date, d]))
  const recent = new Set([today, addDays(today, -1)])
  const out = after.filter((d) => recent.has(d.date) || old.get(d.date) !== JSON.stringify(d.data))
  if (kind === 'sessions') {
    const zero = (date: string): AutoFileDay => ({ date, data: { climb: 0, run: 0 } })
    for (const d of before) if (!now.has(d.date)) out.push(zero(d.date))
    for (const date of recent) if (!now.has(date) && !out.some((d) => d.date === date)) out.push(zero(date))
  }
  return out.sort(byDate)
}

/** Counts of a list of days, per source: how many days carry it and the total. For previews and the script. */
export function autoDaysTotals(days: readonly AutoFileDay[]): {
  sessionDays: number
  climb: number
  run: number
  reachDays: number
  reach: number
} {
  const t = { sessionDays: 0, climb: 0, run: 0, reachDays: 0, reach: 0 }
  for (const { data } of days) {
    if (data.climb !== undefined || data.run !== undefined) t.sessionDays++
    t.climb += data.climb ?? 0
    t.run += data.run ?? 0
    if (data.reach !== undefined) {
      t.reachDays++
      t.reach += data.reach
    }
  }
  return t
}

// --- The link ---------------------------------------------------------------------

/** Wire JSON of one link: { v: 1, days: [{ date, climb?, run?, reach? }] }. */
export function autoPayloadJson(days: readonly AutoFileDay[]): string {
  return JSON.stringify({ v: 1, days: days.map((d) => ({ date: d.date, ...d.data })) })
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export async function encodeAutoParam(days: readonly AutoFileDay[]): Promise<string> {
  const z = await pipe(new TextEncoder().encode(autoPayloadJson(days)), new CompressionStream('deflate-raw'))
  return toBase64Url(z)
}

/** The days of one link, re-validated (never trusts the script). */
export function parseAutoPayloadJson(text: string): AutoDaysResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The import link is damaged (not JSON)'] }
  }
  if (!isObj(raw) || raw.v !== 1) return { ok: false, errors: ['Unknown import link format (expected v 1)'] }
  if (!Array.isArray(raw.days)) return { ok: false, errors: ['days must be an array'] }
  if (raw.days.length > MAX_AUTO_DAYS) return { ok: false, errors: [`Too many days (max ${MAX_AUTO_DAYS})`] }
  const errors: string[] = []
  const seen = new Set<string>()
  const days: AutoFileDay[] = []
  raw.days.forEach((d: unknown, i: number) => {
    const date = isObj(d) ? d.date : undefined
    if (!isAutoDay(date)) {
      errors.push(`days[${i}].date must be YYYY-MM-DD`)
      return
    }
    if (seen.has(date)) errors.push(`${date} appears twice`)
    seen.add(date)
    const rest: Record<string, unknown> = { ...(d as Record<string, unknown>) }
    delete rest.date
    const data = validateAutoData(rest, date, errors)
    if (data) days.push({ date, data })
  })
  if (!errors.length && days.length === 0) errors.push('The link carries no days')
  return errors.length ? { ok: false, errors } : { ok: true, days: days.sort(byDate) }
}

/** Decode a `d` parameter back to validated days. Never writes anything. */
export async function decodeAutoParam(d: string): Promise<AutoDaysResult> {
  const bytes = fromBase64Url(d.trim())
  if (!bytes) return { ok: false, errors: ['The import link is damaged (not base64url)'] }
  if (typeof DecompressionStream === 'undefined')
    return { ok: false, errors: ['This browser cannot open compressed links (needs iOS 16.4 or later)'] }
  let text: string
  try {
    const raw = await pipe(bytes, new DecompressionStream('deflate-raw'))
    if (raw.length > MAX_JSON_CHARS) return { ok: false, errors: ['The import link is too large once unpacked'] }
    text = new TextDecoder('utf-8', { fatal: true }).decode(raw)
  } catch {
    return { ok: false, errors: ['The import link is damaged (cannot unpack it)'] }
  }
  return parseAutoPayloadJson(text)
}

/** The days split into links of at most `max` characters each, oldest first (whole days). */
export async function chunkAutoDays(
  days: readonly AutoFileDay[],
  max: number = AUTO_LINK_MAX_PARAM,
): Promise<{ days: AutoFileDay[]; param: string }[]> {
  if (days.length === 0) throw new Error('No days to send')
  const out: { days: AutoFileDay[]; param: string }[] = []
  let start = 0
  while (start < days.length) {
    // A day is ~10 characters compressed: try everything left, halve until it fits.
    let size = days.length - start
    let best: { days: AutoFileDay[]; param: string } | null = null
    while (size >= 1) {
      const slice = days.slice(start, start + size)
      const param = await encodeAutoParam(slice)
      if (param.length <= max) {
        best = { days: slice, param }
        break
      }
      size = Math.floor(size / 2)
    }
    if (!best) throw new Error(`${days[start]!.date} alone is too large for a link`)
    out.push(best)
    start += best.days.length
  }
  return out
}

// --- Import plan --------------------------------------------------------------------

export interface AutoImportPlan {
  upserts: LifeAutoDay[]
  added: string[]
  changed: string[]
  unchanged: number
  /** Every day of the link, for the preview's totals. */
  days: AutoFileDay[]
}

const sameData = (a: LifeAutoDayData, b: LifeAutoDayData) => KEY_LIST.every((k) => a[k] === b[k])

/** Upsert by day, merged per key onto what is stored: only new and changed days are written; days absent
 *  from the link, and keys a day of the link does not carry, are kept. Never writes. */
export function planAutoImport(
  days: readonly AutoFileDay[],
  stored: readonly LifeAutoDay[],
  now: number,
): AutoImportPlan {
  const byId = new Map(stored.map((r) => [r.id, r]))
  const plan: AutoImportPlan = { upserts: [], added: [], changed: [], unchanged: 0, days: [...days] }
  for (const d of days) {
    const old = byId.get(d.date)
    const data: LifeAutoDayData = { ...old?.data, ...d.data }
    if (old && sameData(old.data, data)) {
      plan.unchanged++
      continue
    }
    ;(old ? plan.changed : plan.added).push(d.date)
    plan.upserts.push({ id: d.date, data, updatedAt: now })
  }
  return plan
}

/** A pulled row, re-validated like an import; null when malformed. */
export function normalizeAutoDay(row: unknown): LifeAutoDay | null {
  if (!isObj(row) || !isAutoDay(row.id) || typeof row.updatedAt !== 'number') return null
  const errors: string[] = []
  const data = validateAutoData(row.data, row.id, errors)
  return data && !errors.length ? { id: row.id, data, updatedAt: row.updatedAt } : null
}

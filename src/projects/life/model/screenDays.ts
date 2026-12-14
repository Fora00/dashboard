import type { HabitAppLimit, LifeScreenClaude, LifeScreenDay, LifeScreenDayData } from '../../../lib/db'
import { fromBase64Url, toBase64Url } from '../../../lib/base64url.ts'
import { addDays } from '../../../lib/dates.ts'

// Measured screen time (12/12/2026). ~/life/_sync/screentime.py writes
// ~/life/_sync/screentime/dashboard.json at every sync (the contract, version
// 1): one object per day with Mac and iPhone Screen Time, night time, Claude
// Code sessions, categories and apps, all durations in seconds. The link
// script (scripts/life-screen-link.ts) validates it here, sends the days as
// `#/import?screen=<d>` (d = base64url(deflate-raw(JSON)), chunked by days
// like the Soldi link) and the hub upserts them by day (never deletes: the
// dashboard keeps the history after macOS purges it). Pure: no React, no
// Dexie, loadable by plain node.

export const SCREEN_FILE_VERSION = 1
/** Longest `d` the hub accepts for one screen part (same budget as the Soldi link). */
export const SCREEN_LINK_MAX_PARAM = 20_000
/** Uncompressed JSON cap of one link. */
const MAX_JSON_CHARS = 2_000_000
/** Most days one file or link carries (a few years). */
export const MAX_SCREEN_DAYS = 2000
/** Most entries in one name → seconds map (apps, categories, projects). */
export const MAX_SCREEN_KEYS = 120
/** Longest app / category / project name. */
export const MAX_SCREEN_NAME = 80
/** Seconds cap of one value: a day and a bit (a sum of devices can't pass two days). */
export const MAX_SCREEN_SECONDS = 2 * 86_400
/** Cap of a count (messages, sessions). */
export const MAX_SCREEN_COUNT = 100_000

export interface ScreenFileDay {
  date: string
  data: LifeScreenDayData
}

export type ScreenResult = { ok: true; days: ScreenFileDay[] } | { ok: false; errors: string[] }

const DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export const isScreenDay = (v: unknown): v is string => typeof v === 'string' && DAY_RE.test(v)
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max

function secondsMap(v: unknown, path: string, err: (m: string) => void): Record<string, number> {
  const out: Record<string, number> = {}
  if (v === undefined) return out
  if (!isObj(v)) {
    err(`${path} must be an object`)
    return out
  }
  const keys = Object.keys(v)
  if (keys.length > MAX_SCREEN_KEYS) err(`${path} has ${keys.length} entries (max ${MAX_SCREEN_KEYS})`)
  for (const k of keys.slice(0, MAX_SCREEN_KEYS)) {
    const name = k.trim()
    if (!name || name.length > MAX_SCREEN_NAME) err(`${path}: bad name "${k.slice(0, 40)}"`)
    else if (!isNum(v[k], MAX_SCREEN_SECONDS)) err(`${path}.${name} must be whole seconds`)
    else out[name] = v[k]
  }
  return out
}

/** Validate one day object (the contract's shape, without `date`). */
export function validateScreenData(v: unknown, path: string, errors: string[]): LifeScreenDayData | null {
  const before = errors.length
  const err = (m: string) => {
    errors.push(m)
  }
  if (!isObj(v)) {
    err(`${path} must be an object`)
    return null
  }
  const n = (k: string, max = MAX_SCREEN_SECONDS, optional = false) => {
    const x = optional ? (v[k] ?? 0) : v[k]
    if (!isNum(x, max)) {
      err(`${path}.${k} must be whole seconds`)
      return 0
    }
    return x
  }
  const c = isObj(v.claude) ? v.claude : {}
  if (v.claude !== undefined && !isObj(v.claude)) err(`${path}.claude must be an object`)
  const cn = (k: keyof Omit<LifeScreenClaude, 'projects'>, max: number) => {
    const x = c[k] ?? 0
    if (!isNum(x, max)) {
      err(`${path}.claude.${k} must be a whole number`)
      return 0
    }
    return x
  }
  const claude: LifeScreenClaude = {
    active: cn('active', MAX_SCREEN_SECONDS),
    messages: cn('messages', MAX_SCREEN_COUNT),
    sessions: cn('sessions', MAX_SCREEN_COUNT),
    night_messages: cn('night_messages', MAX_SCREEN_COUNT),
    projects: secondsMap(c.projects, `${path}.claude.projects`, err),
  }
  const categories: LifeScreenDayData['categories'] = {}
  if (v.categories !== undefined && !isObj(v.categories)) err(`${path}.categories must be an object`)
  else if (isObj(v.categories)) {
    const keys = Object.keys(v.categories)
    if (keys.length > MAX_SCREEN_KEYS) err(`${path}.categories has too many entries`)
    for (const k of keys.slice(0, MAX_SCREEN_KEYS)) {
      const cat = v.categories[k]
      const name = k.trim()
      if (!name || name.length > MAX_SCREEN_NAME || !isObj(cat)) {
        err(`${path}.categories: bad entry "${k.slice(0, 40)}"`)
        continue
      }
      const mac = cat.mac ?? 0
      const iphone = cat.iphone ?? 0
      const ipad = cat.ipad ?? 0
      if (!isNum(mac, MAX_SCREEN_SECONDS) || !isNum(iphone, MAX_SCREEN_SECONDS) || !isNum(ipad, MAX_SCREEN_SECONDS))
        err(`${path}.categories.${name} must be whole seconds`)
      else categories[name] = { mac, iphone, ipad }
    }
  }
  const a = isObj(v.apps) ? v.apps : {}
  if (v.apps !== undefined && !isObj(v.apps)) err(`${path}.apps must be an object`)
  const data: LifeScreenDayData = {
    partial: v.partial === true,
    mac: n('mac'),
    iphone: n('iphone'),
    ipad: n('ipad', MAX_SCREEN_SECONDS, true),
    night: n('night'),
    claude,
    categories,
    apps: {
      iphone: secondsMap(a.iphone, `${path}.apps.iphone`, err),
      ipad: secondsMap(a.ipad, `${path}.apps.ipad`, err),
      mac: secondsMap(a.mac, `${path}.apps.mac`, err),
      web: secondsMap(a.web, `${path}.apps.web`, err),
    },
  }
  if (typeof v.partial !== 'boolean' && v.partial !== undefined) err(`${path}.partial must be true or false`)
  return errors.length > before ? null : data
}

function validateDays(raw: unknown, errors: string[]): ScreenFileDay[] {
  const err = (m: string) => {
    errors.push(m)
  }
  const out: ScreenFileDay[] = []
  if (!Array.isArray(raw)) {
    err('days must be an array')
    return out
  }
  if (raw.length > MAX_SCREEN_DAYS) {
    err(`Too many days: ${raw.length} (max ${MAX_SCREEN_DAYS})`)
    return out
  }
  const seen = new Set<string>()
  raw.forEach((d, i) => {
    const date = isObj(d) ? d.date : undefined
    if (!isScreenDay(date)) {
      err(`days[${i}].date must be YYYY-MM-DD`)
      return
    }
    if (seen.has(date)) err(`${date} appears twice`)
    seen.add(date)
    const data = validateScreenData(d, date, errors)
    if (data) out.push({ date, data })
  })
  return out.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0))
}

/** Validate the contract file (version 1). Days come back sorted by date. */
export function validateScreenFile(value: unknown): ScreenResult {
  const errors: string[] = []
  if (!isObj(value)) return { ok: false, errors: ['The file must be a JSON object'] }
  if (value.version !== SCREEN_FILE_VERSION)
    return { ok: false, errors: [`Unknown version ${JSON.stringify(value.version)} (expected ${SCREEN_FILE_VERSION})`] }
  const days = validateDays(value.days, errors)
  return errors.length ? { ok: false, errors } : { ok: true, days }
}

export function parseScreenFileJson(text: string): ScreenResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The file is not JSON'] }
  }
  return validateScreenFile(raw)
}

// --- The link ---------------------------------------------------------------------

/** Wire JSON of one link: { v: 1, days: [{ date, ...data }] }. */
export function screenPayloadJson(days: readonly ScreenFileDay[]): string {
  return JSON.stringify({ v: 1, days: days.map((d) => ({ date: d.date, ...d.data })) })
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export async function encodeScreenParam(days: readonly ScreenFileDay[]): Promise<string> {
  const z = await pipe(new TextEncoder().encode(screenPayloadJson(days)), new CompressionStream('deflate-raw'))
  return toBase64Url(z)
}

/** The days of one link, re-validated (never trusts the script). */
export function parseScreenPayloadJson(text: string): ScreenResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The import link is damaged (not JSON)'] }
  }
  if (!isObj(raw) || raw.v !== 1) return { ok: false, errors: ['Unknown import link format (expected v 1)'] }
  const errors: string[] = []
  const days = validateDays(raw.days, errors)
  if (!errors.length && days.length === 0) errors.push('The link carries no days')
  return errors.length ? { ok: false, errors } : { ok: true, days }
}

/** Decode a `d` parameter back to validated days. Never writes anything. */
export async function decodeScreenParam(d: string): Promise<ScreenResult> {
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
  return parseScreenPayloadJson(text)
}

/** The days split into links of at most `max` characters each, oldest first (greedy, whole days). */
export async function chunkScreenDays(
  days: readonly ScreenFileDay[],
  max: number = SCREEN_LINK_MAX_PARAM,
): Promise<{ days: ScreenFileDay[]; param: string }[]> {
  if (days.length === 0) throw new Error('No days to send')
  const out: { days: ScreenFileDay[]; param: string }[] = []
  let start = 0
  while (start < days.length) {
    let best: { days: ScreenFileDay[]; param: string } | null = null
    let end = start
    // Grow the chunk one day at a time; a typical day is ~400 characters compressed.
    for (; end < days.length; end++) {
      const slice = days.slice(start, end + 1)
      const param = await encodeScreenParam(slice)
      if (param.length > max) break
      best = { days: slice, param }
    }
    if (!best) throw new Error(`${days[start]!.date} alone is too large for a link`)
    out.push(best)
    start += best.days.length
  }
  return out
}

/** Days whose data differs between two files, plus today and yesterday when present (the iPhone data arrives late). */
export function changedScreenDays(
  before: readonly ScreenFileDay[],
  after: readonly ScreenFileDay[],
  today: string,
): string[] {
  const old = new Map(before.map((d) => [d.date, JSON.stringify(d.data)]))
  const recent = new Set([today, addDays(today, -1)])
  return after.filter((d) => recent.has(d.date) || old.get(d.date) !== JSON.stringify(d.data)).map((d) => d.date)
}

// --- Import plan --------------------------------------------------------------------

export interface ScreenImportPlan {
  upserts: LifeScreenDay[]
  added: string[]
  changed: string[]
  unchanged: number
  /** Every day of the link, for the preview's week totals. */
  days: ScreenFileDay[]
}

/** Stable comparison of two day objects (key order may differ). */
function sameData(a: LifeScreenDayData, b: LifeScreenDayData): boolean {
  const norm = (x: unknown): unknown =>
    isObj(x)
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map((k) => [k, norm(x[k])]),
        )
      : x
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b))
}

/** Upsert by day: new and changed days only; days absent from the link are kept. Never writes. */
export function planScreenImport(
  days: readonly ScreenFileDay[],
  stored: readonly LifeScreenDay[],
  now: number,
): ScreenImportPlan {
  const byId = new Map(stored.map((r) => [r.id, r]))
  const plan: ScreenImportPlan = { upserts: [], added: [], changed: [], unchanged: 0, days: [...days] }
  for (const d of days) {
    const old = byId.get(d.date)
    if (old && sameData(old.data, d.data)) {
      plan.unchanged++
      continue
    }
    ;(old ? plan.changed : plan.added).push(d.date)
    plan.upserts.push({ id: d.date, data: d.data, updatedAt: now })
  }
  return plan
}

/** A pulled row, re-validated like an import; null when malformed. */
export function normalizeScreenDay(row: unknown): LifeScreenDay | null {
  if (!isObj(row) || !isScreenDay(row.id) || typeof row.updatedAt !== 'number') return null
  const errors: string[] = []
  const data = validateScreenData(row.data, row.id, errors)
  return data && !errors.length ? { id: row.id, data, updatedAt: row.updatedAt } : null
}

// --- Reading the days ----------------------------------------------------------------

/** Minutes, rounded. */
export const minutesOf = (s: number) => Math.round(s / 60)

/** Seconds an app was used on the iPhone that day (name matched case-insensitively). */
export function iphoneAppSeconds(day: LifeScreenDayData, app: string): number {
  const key = app.trim().toLowerCase()
  let total = 0
  for (const [name, s] of Object.entries(day.apps.iphone)) if (name.toLowerCase() === key) total += s
  return total
}

/** The measured days from `from` to `to` (inclusive), by date. */
export function screenDaysIn(rows: readonly LifeScreenDay[], from: string, to: string): Map<string, LifeScreenDayData> {
  const out = new Map<string, LifeScreenDayData>()
  for (const r of rows) if (r.id >= from && r.id <= to) out.set(r.id, r.data)
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : 1)))
}

export interface ScreenPeriodStats {
  /** Measured whole days in the period (a partial day, still in progress, is left out of every figure). */
  days: number
  /** Partial days (in progress when exported) that were left out. */
  partialDays: number
  /** Per-day averages, seconds (over the measured days). */
  avg: { mac: number; iphone: number; ipad: number; night: number; claude: number; messages: number }
  /** Totals, seconds (messages: a count). */
  total: {
    mac: number
    iphone: number
    ipad: number
    night: number
    claude: number
    messages: number
    nightMessages: number
  }
  /** Claude Code active seconds per project. */
  projects: Record<string, number>
  /** Seconds per category (Mac + iPhone + iPad). */
  categories: Record<string, number>
  /** iPhone apps by seconds, biggest first. */
  iphoneApps: { app: string; seconds: number }[]
}

function addInto(m: Record<string, number>, k: string, v: number) {
  m[k] = (m[k] ?? 0) + v
}

/**
 * Totals and per-day averages of the measured days in a map (screenDaysIn).
 * LS1b: a partial day (the export ran while it was in progress: today) is left
 * out by default, so half a morning never drags the per-day averages and the
 * comparisons of the measured view down. The week's totals (Sunday answers,
 * export) pass `includePartial`: those minutes are real.
 */
export function screenStats(
  all: ReadonlyMap<string, LifeScreenDayData>,
  opts: { includePartial?: boolean } = {},
): ScreenPeriodStats {
  const days = opts.includePartial ? all : new Map([...all].filter(([, d]) => !d.partial))
  const total = { mac: 0, iphone: 0, ipad: 0, night: 0, claude: 0, messages: 0, nightMessages: 0 }
  const projects: Record<string, number> = {}
  const categories: Record<string, number> = {}
  const apps: Record<string, number> = {}
  for (const d of days.values()) {
    total.mac += d.mac
    total.iphone += d.iphone
    total.ipad += d.ipad
    total.night += d.night
    total.claude += d.claude.active
    total.messages += d.claude.messages
    total.nightMessages += d.claude.night_messages
    for (const [k, v] of Object.entries(d.claude.projects)) addInto(projects, k, v)
    for (const [k, v] of Object.entries(d.categories)) addInto(categories, k, v.mac + v.iphone + v.ipad)
    for (const [k, v] of Object.entries(d.apps.iphone)) addInto(apps, k, v)
  }
  const n = days.size
  const per = (x: number) => (n ? Math.round(x / n) : 0)
  return {
    days: n,
    partialDays: all.size - n,
    avg: {
      mac: per(total.mac),
      iphone: per(total.iphone),
      ipad: per(total.ipad),
      night: per(total.night),
      claude: per(total.claude),
      messages: n ? Math.round((total.messages / n) * 10) / 10 : 0,
    },
    total,
    projects,
    categories,
    iphoneApps: Object.entries(apps)
      .map(([app, seconds]) => ({ app, seconds }))
      .sort((a, b) => b.seconds - a.seconds || a.app.localeCompare(b.app)),
  }
}

/** Categories that moved most between two periods (per-day averages, seconds), biggest change first. */
export function categoryMoves(
  now: ScreenPeriodStats,
  before: ScreenPeriodStats,
  limit = 4,
): { category: string; now: number; before: number }[] {
  if (!now.days || !before.days) return []
  const keys = new Set([...Object.keys(now.categories), ...Object.keys(before.categories)])
  return [...keys]
    .map((category) => ({
      category,
      now: Math.round((now.categories[category] ?? 0) / now.days),
      before: Math.round((before.categories[category] ?? 0) / before.days),
    }))
    .filter((m) => Math.abs(m.now - m.before) >= 5 * 60)
    .sort((a, b) => Math.abs(b.now - b.before) - Math.abs(a.now - a.before))
    .slice(0, limit)
}

/** "1h 05" / "45 min" from seconds. */
export function screenDuration(s: number): string {
  const m = Math.round(s / 60)
  const h = Math.floor(m / 60)
  const r = m % 60
  return h ? `${h}h ${String(r).padStart(2, '0')}` : `${r} min`
}

/** The Sunday check's category questions (Apple Screen Time's categories, SCREEN_QUESTIONS). */
export const SUNDAY_CATEGORY_IDS = [
  'screen-social',
  'screen-entertainment',
  'screen-productivity',
  'screen-creativity',
  'screen-games',
  'screen-info',
  'screen-education',
  'screen-health',
  'screen-utilities',
  'screen-travel',
  'screen-shopping',
  'screen-other',
] as const

/** Life's categories (~/life categories.tsv) → the closest Apple category question; the rest → Altro.
 *  An approximation: Apple files some apps elsewhere. */
export const APPLE_CATEGORY_OF: Readonly<Record<string, (typeof SUNDAY_CATEGORY_IDS)[number]>> = {
  social: 'screen-social',
  chat: 'screen-social',
  dating: 'screen-social',
  video: 'screen-entertainment',
  lavoro: 'screen-productivity',
  giochi: 'screen-games',
  info: 'screen-info',
  utilità: 'screen-utilities',
  browser: 'screen-utilities',
  acquisti: 'screen-shopping',
}

/** The Sunday answers the measured week suggests: iPhone total and daily average in minutes, the iPhone apps
 *  (top `top` plus every limited app, weekly minutes). null when the week has no measured day. */
export function measuredSundayAnswers(
  days: ReadonlyMap<string, LifeScreenDayData>,
  limited: readonly string[],
  top = 7,
): {
  total: number
  avg: number
  apps: { app: string; minutes: number }[]
  /** Weekly iPhone minutes per Sunday category question id (APPLE_CATEGORY_OF; 0 when none). */
  categories: Record<string, number>
  days: number
} | null {
  if (days.size === 0) return null
  const cats: Record<string, number> = Object.fromEntries(SUNDAY_CATEGORY_IDS.map((id) => [id, 0]))
  for (const d of days.values())
    for (const [name, v] of Object.entries(d.categories)) {
      const id = APPLE_CATEGORY_OF[name] ?? 'screen-other'
      cats[id] = (cats[id] ?? 0) + v.iphone
    }
  const s = screenStats(days, { includePartial: true })
  const pick = s.iphoneApps.slice(0, top).map((a) => ({ app: a.app, minutes: minutesOf(a.seconds) }))
  for (const app of limited) {
    if (pick.some((p) => p.app.toLowerCase() === app.toLowerCase())) continue
    let sec = 0
    for (const d of days.values()) sec += iphoneAppSeconds(d, app)
    pick.push({ app, minutes: minutesOf(sec) })
  }
  return {
    total: minutesOf(s.total.iphone),
    avg: minutesOf(s.avg.iphone),
    apps: pick.filter((p) => p.app),
    categories: Object.fromEntries(Object.entries(cats).map(([id, sec]) => [id, minutesOf(sec)])),
    days: s.days,
  }
}

/** The `## Screen (measured)` block of an export, or [] when the period has no measured day. Totals only. */
export function screenExportLines(
  days: ReadonlyMap<string, LifeScreenDayData>,
  limits: readonly HabitAppLimit[],
): string[] {
  if (days.size === 0) return []
  const s = screenStats(days, { includePartial: true })
  const out = ['## Screen (measured)', '']
  out.push(`- Days measured: ${s.days}`)
  out.push(
    `- Per day: Mac ${screenDuration(s.avg.mac)} · iPhone ${screenDuration(s.avg.iphone)}${s.total.ipad ? ` · iPad ${screenDuration(s.avg.ipad)}` : ''} · night ${screenDuration(s.avg.night)}`,
  )
  out.push(
    `- Claude Code per day: ${screenDuration(s.avg.claude)} active, ${s.avg.messages} messages (${s.total.nightMessages} at night in the period)`,
  )
  for (const l of limits) {
    const perDay: number[] = []
    let over = 0
    for (const d of days.values()) {
      const m = iphoneAppSeconds(d, l.app) / 60
      perDay.push(m)
      if (m > l.minutes) over++
    }
    const avg = perDay.reduce((a, b) => a + b, 0) / (perDay.length || 1)
    out.push(`- ${l.app}: ${Math.round(avg)} min/day (limit ${l.minutes}), over on ${over} of ${perDay.length} days`)
  }
  out.push('')
  return out
}

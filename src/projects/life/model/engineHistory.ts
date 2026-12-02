import type {
  LifeAttentionShares,
  LifeEngineKey,
  LifeEngineWeek,
  LifeEngineWeekHealth,
  LifeWeekEngines,
} from '../../../lib/db'
import { ATTENTION_KEYS, isAttentionKey } from './attention.ts'
import { LIFE_CAPS } from './constants.ts'
import { ENGINES, isEngineKey } from './engines.ts'

// Engine history (EA1b): per past week, where the Life work went per engine
// (`work`), what he talked about (`talk`, from W45), habits done per engine and
// the Physical Health counts. Made on the Mac by ~/life/_sync/engines-history.py
// (~/life/_sync/dashboard/engines-history.json, never copied here), carried by
// `npm run life:engines-link` into the import hub (#/import?engines=…) and
// stored one row per week in lifeEngineWeeks / life_engine_weeks, independent
// of the week plans (past weeks have none). Counts only, no text.
//
// File shape (what the validator accepts):
//   { generated?, note?, weeks: [{ week: '2026-W48',
//       work: { lines, share: { <engineKey|'me'|'system'>: % } },
//       talk: { messages, share },
//       habitsDone: { <engineKey>: n },
//       health: { climbs, climbsUnticked, climbMin, climbVote|null, runs, runKm, mealDays|null } }] }
// `note` is free text: accepted and dropped, never stored nor put in a link.
// The ISO week becomes its Monday ('YYYY-MM-DD'), the key of every Life week.
//
// Import = upsert by week: a week already stored with the same numbers is left
// alone (re-importing the same file writes nothing), weeks absent from the
// file are kept. Pure: no React, no Dexie.

/** One validated week, before it gets its row fields (id, updatedAt). */
export type EngineHistoryWeek = Omit<LifeEngineWeek, 'id' | 'updatedAt'>

export interface EngineHistory {
  /** The file's `generated` stamp when it is a short string, else null (shown in the preview only). */
  generated: string | null
  /** Oldest first, one per week. */
  weeks: EngineHistoryWeek[]
}

export type EngineHistoryResult = { ok: true; history: EngineHistory } | { ok: false; errors: string[] }

/** Raw text beyond this is refused before JSON.parse. */
const MAX_INPUT_CHARS = 500_000
const ISO_WEEK = /^(\d{4})-W(\d{2})$/
const HEALTH_KEYS = ['climbs', 'climbsUnticked', 'climbMin', 'climbVote', 'runs', 'runKm', 'mealDays'] as const

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const p2 = (n: number) => String(n).padStart(2, '0')

/** '2026-W48' → '2026-11-23' (its Monday), or null when it is not a real ISO week. */
export function isoWeekMonday(week: unknown): string | null {
  if (typeof week !== 'string') return null
  const m = ISO_WEEK.exec(week)
  if (!m) return null
  const year = Number(m[1])
  const n = Number(m[2])
  if (n < 1 || n > 53) return null
  // Week 1 holds 4 January; its Monday is the start of the ISO year.
  const jan4 = Date.UTC(year, 0, 4)
  const dow = (new Date(jan4).getUTCDay() + 6) % 7
  const monday = new Date(jan4 + ((n - 1) * 7 - dow) * 86_400_000)
  // Week 53 exists only when its Thursday is still in `year`.
  const thursday = new Date(monday.getTime() + 3 * 86_400_000)
  if (thursday.getUTCFullYear() !== year) return null
  return `${monday.getUTCFullYear()}-${p2(monday.getUTCMonth() + 1)}-${p2(monday.getUTCDate())}`
}

/** '2026-11-23' → '2026-W48'. */
export function mondayIsoWeek(monday: string): string {
  const [y, mo, d] = monday.split('-').map(Number) as [number, number, number]
  const thursday = new Date(Date.UTC(y, mo - 1, d + 3))
  const year = thursday.getUTCFullYear()
  const week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 / 7) + 1
  return `${year}-W${p2(week)}`
}

const isCount = (v: unknown, max: number = LIFE_CAPS.engineHistoryCount): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max

function shares(raw: unknown, path: string, err: (m: string) => void): LifeAttentionShares {
  const out: LifeAttentionShares = {}
  if (!isObj(raw)) {
    err(`${path} must be an object of shares`)
    return out
  }
  let sum = 0
  for (const [k, v] of Object.entries(raw)) {
    if (!isAttentionKey(k)) err(`${path}: unknown engine "${k.slice(0, 40)}"`)
    else if (!isCount(v, LIFE_CAPS.engineShare)) err(`${path}.${k} must be a whole number from 0 to 100`)
    else sum += v
  }
  if (sum > LIFE_CAPS.engineHistoryShareSum) err(`${path}: the shares add up to ${sum}, over 100`)
  // Canonical order, zero shares dropped: two equal weeks compare equal.
  for (const k of ATTENTION_KEYS) {
    const v = raw[k]
    if (isCount(v, LIFE_CAPS.engineShare) && v > 0) out[k] = v
  }
  return out
}

function block(raw: unknown, path: string, countKey: 'lines' | 'messages', err: (m: string) => void) {
  if (!isObj(raw)) {
    err(`${path} must be { ${countKey}, share }`)
    return { count: 0, share: {} }
  }
  const count = raw[countKey]
  if (!isCount(count)) err(`${path}.${countKey} must be a whole number from 0 to ${LIFE_CAPS.engineHistoryCount}`)
  return { count: isCount(count) ? count : 0, share: shares(raw.share, `${path}.share`, err) }
}

function habitsDone(raw: unknown, path: string, err: (m: string) => void): Partial<Record<LifeEngineKey, number>> {
  const out: Partial<Record<LifeEngineKey, number>> = {}
  if (raw === undefined || raw === null) return out
  if (!isObj(raw)) {
    err(`${path} must be an object of counts`)
    return out
  }
  for (const [k, v] of Object.entries(raw)) {
    if (!isEngineKey(k)) err(`${path}: unknown engine "${k.slice(0, 40)}"`)
    else if (!isCount(v)) err(`${path}.${k} must be a whole number from 0 to ${LIFE_CAPS.engineHistoryCount}`)
  }
  for (const { key } of ENGINES) {
    const v = raw[key]
    if (isCount(v) && v > 0) out[key] = v
  }
  return out
}

function health(raw: unknown, path: string, err: (m: string) => void): LifeEngineWeekHealth {
  const out: LifeEngineWeekHealth = {
    climbs: 0,
    climbsUnticked: 0,
    climbMin: 0,
    climbVote: null,
    runs: 0,
    runKm: 0,
    mealDays: null,
  }
  if (!isObj(raw)) {
    err(`${path} must be an object`)
    return out
  }
  for (const k of Object.keys(raw)) {
    if (!(HEALTH_KEYS as readonly string[]).includes(k)) err(`${path}: unknown field "${k.slice(0, 40)}"`)
  }
  const count = (k: 'climbs' | 'climbsUnticked' | 'runs', max = LIFE_CAPS.engineHistoryCount) => {
    const v = raw[k] ?? 0
    if (isCount(v, max)) out[k] = v
    else err(`${path}.${k} must be a whole number from 0 to ${max}`)
  }
  count('climbs')
  count('climbsUnticked')
  count('runs')
  const min = raw.climbMin ?? 0
  if (isCount(min, LIFE_CAPS.engineHistoryMinutes)) out.climbMin = min
  else err(`${path}.climbMin must be whole minutes from 0 to ${LIFE_CAPS.engineHistoryMinutes}`)
  const vote = raw.climbVote ?? null
  if (vote === null) out.climbVote = null
  else if (typeof vote === 'number' && Number.isFinite(vote) && vote >= 0 && vote <= LIFE_CAPS.engineHistoryVote)
    out.climbVote = Math.round(vote * 10) / 10
  else err(`${path}.climbVote must be null or a number from 0 to ${LIFE_CAPS.engineHistoryVote}`)
  const km = raw.runKm ?? 0
  if (typeof km === 'number' && Number.isFinite(km) && km >= 0 && km <= LIFE_CAPS.engineHistoryKm)
    out.runKm = Math.round(km * 10) / 10
  else err(`${path}.runKm must be a number from 0 to ${LIFE_CAPS.engineHistoryKm}`)
  const meals = raw.mealDays ?? null
  if (meals === null) out.mealDays = null
  else if (isCount(meals, 7)) out.mealDays = meals
  else err(`${path}.mealDays must be null or a whole number from 0 to 7`)
  return out
}

/**
 * Validate the parsed history. Every error is reported (path first), never a
 * partial history: weeks must be real ISO weeks, unique, at most
 * LIFE_CAPS.engineHistoryWeeks of them.
 */
export function validateEngineHistory(value: unknown): EngineHistoryResult {
  const errors: string[] = []
  const err = (m: string) => errors.push(m)
  if (!isObj(value)) return { ok: false, errors: ['The engine history must be a JSON object'] }
  for (const k of Object.keys(value)) {
    if (!['generated', 'note', 'weeks'].includes(k)) err(`Unknown field "${k.slice(0, 40)}"`)
  }
  const generated =
    typeof value.generated === 'string' && value.generated.length <= 40 ? value.generated.trim() || null : null
  if (!Array.isArray(value.weeks)) return { ok: false, errors: [...errors, 'weeks must be an array'] }
  if (value.weeks.length > LIFE_CAPS.engineHistoryWeeks)
    return { ok: false, errors: [`Too many weeks: ${value.weeks.length} (max ${LIFE_CAPS.engineHistoryWeeks})`] }
  const seen = new Set<string>()
  const weeks: EngineHistoryWeek[] = []
  value.weeks.forEach((raw, i) => {
    const path = `weeks[${i}]`
    if (!isObj(raw)) {
      err(`${path} must be an object`)
      return
    }
    for (const k of Object.keys(raw)) {
      if (!['week', 'work', 'talk', 'habitsDone', 'health'].includes(k))
        err(`${path}: unknown field "${k.slice(0, 40)}"`)
    }
    const monday = isoWeekMonday(raw.week)
    if (!monday) {
      err(`${path}.week must be an ISO week like 2026-W48`)
      return
    }
    if (seen.has(monday)) err(`${path}: ${String(raw.week)} appears twice`)
    seen.add(monday)
    const work = block(raw.work, `${path}.work`, 'lines', err)
    const talk = raw.talk === undefined ? { count: 0, share: {} } : block(raw.talk, `${path}.talk`, 'messages', err)
    weeks.push({
      week: monday,
      work: { lines: work.count, share: work.share },
      talk: { messages: talk.count, share: talk.share },
      habitsDone: habitsDone(raw.habitsDone, `${path}.habitsDone`, err),
      health: health(raw.health, `${path}.health`, err),
    })
  })
  if (errors.length > 0) return { ok: false, errors }
  weeks.sort((a, b) => a.week.localeCompare(b.week))
  return { ok: true, history: { generated, weeks } }
}

/** Parse and validate the history file's text. */
export function parseEngineHistoryJson(text: string): EngineHistoryResult {
  if (text.length > MAX_INPUT_CHARS)
    return { ok: false, errors: [`The input is too large (over ${MAX_INPUT_CHARS / 1000} KB)`] }
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (e) {
    return { ok: false, errors: [`Not valid JSON: ${e instanceof Error ? e.message : String(e)}`] }
  }
  return validateEngineHistory(value)
}

/**
 * The history as the link carries it: the same file shape, ISO weeks, `note`
 * dropped (counts only), keys in canonical order. parseEngineHistoryJson
 * accepts it back unchanged.
 */
export function engineHistoryWire(h: EngineHistory): string {
  return JSON.stringify({
    ...(h.generated ? { generated: h.generated } : {}),
    weeks: h.weeks.map((w) => ({
      week: mondayIsoWeek(w.week),
      work: w.work,
      talk: w.talk,
      habitsDone: w.habitsDone,
      health: w.health,
    })),
  })
}

/** Canonical JSON of a week's numbers (validated rows have canonical key order). */
function contentKey(w: EngineHistoryWeek): string {
  return JSON.stringify([w.work, w.talk, w.habitsDone, w.health])
}

export interface EngineHistoryPlan {
  /** Rows to write (updatedAt = `now`): the new and the changed weeks. */
  upserts: LifeEngineWeek[]
  added: string[]
  changed: string[]
  unchanged: number
  from: string | null
  to: string | null
}

/** What importing `history` over the stored rows writes: upsert by week, nothing deleted. */
export function planEngineHistoryImport(
  history: EngineHistory,
  stored: readonly LifeEngineWeek[],
  now: number,
): EngineHistoryPlan {
  const byWeek = new Map(stored.map((r) => [r.id, r]))
  const plan: EngineHistoryPlan = {
    upserts: [],
    added: [],
    changed: [],
    unchanged: 0,
    from: history.weeks[0]?.week ?? null,
    to: history.weeks.at(-1)?.week ?? null,
  }
  for (const w of history.weeks) {
    const old = byWeek.get(w.week)
    if (old && contentKey(normalizeEngineWeek(old) ?? old) === contentKey(w)) {
      plan.unchanged++
      continue
    }
    ;(old ? plan.changed : plan.added).push(w.week)
    plan.upserts.push({ id: w.week, ...w, updatedAt: now })
  }
  return plan
}

/**
 * A stored or pulled row re-checked with the same rules (a remote row is
 * never trusted), in canonical form; null when it is malformed.
 */
export function normalizeEngineWeek(row: unknown): LifeEngineWeek | null {
  if (!isObj(row) || typeof row.id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.id)) return null
  const r = validateEngineHistory({
    weeks: [
      { week: mondayIsoWeek(row.id), work: row.work, talk: row.talk, habitsDone: row.habitsDone, health: row.health },
    ],
  })
  if (!r.ok || r.history.weeks[0]!.week !== row.id) return null
  const updatedAt = Number(row.updatedAt)
  return { id: row.id, ...r.history.weeks[0]!, updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0 }
}

// --- Selectors ---------------------------------------------------------------

/**
 * The week's `work` as engine attention (no lens: the history has none), or
 * null when the week has no work lines.
 */
export function historyEngines(row: LifeEngineWeek | null | undefined): LifeWeekEngines | null {
  if (!row || !isObj(row.work) || !isObj(row.work.share)) return null
  const attention: LifeAttentionShares = {}
  for (const k of ATTENTION_KEYS) {
    const v = row.work.share[k]
    if (isCount(v, LIFE_CAPS.engineShare) && v > 0) attention[k] = v
  }
  if (Object.keys(attention).length === 0) return null
  return { attention, lens: null, lensNote: '' }
}

/** Rows by week ('YYYY-MM-DD' Monday). */
export function engineHistoryByWeek(rows: readonly LifeEngineWeek[]): Map<string, LifeEngineWeek> {
  return new Map(rows.map((r) => [r.week ?? r.id, r]))
}

/** Physical Health counts per week, oldest first (for the lens trend / HB5d). */
export function healthWeeks(rows: readonly LifeEngineWeek[]): { week: string; health: LifeEngineWeekHealth }[] {
  return [...rows].sort((a, b) => a.id.localeCompare(b.id)).map((r) => ({ week: r.id, health: r.health }))
}

/** What he talked about per week, oldest first; weeks without messages left out. */
export function talkWeeks(
  rows: readonly LifeEngineWeek[],
): { week: string; messages: number; share: LifeAttentionShares }[] {
  return [...rows]
    .sort((a, b) => a.id.localeCompare(b.id))
    .filter((r) => r.talk?.messages > 0)
    .map((r) => ({ week: r.id, messages: r.talk.messages, share: r.talk.share }))
}

import type { Habit } from '../../lib/db'
import { decodeLinkParam, toBase64Url } from '../../lib/base64url.ts'
import {
  MAX_EMOJI_LENGTH,
  MAX_GRACE,
  MAX_NAME_LENGTH,
  MAX_PER_DAY,
  MAX_TARGET,
  MAX_TEXT_LENGTH,
  MAX_LIMIT_APP_LENGTH,
  MAX_LIMIT_MINUTES,
  MAX_MONEY_CATEGORY_LENGTH,
  MAX_MONEY_LIMITS,
  MAX_MONEY_MONTHLY_CENTS,
  MAX_MEASURE_LIMITS,
  MAX_MEAL_MIN,
  MAX_LEVEL_UNIT_LENGTH,
  MAX_LEVEL_VALUE,
  clipEmoji,
  hasCycleEnd,
} from '../../lib/habitCaps.ts'
import { daysText, formatQty, tapsText } from './habitLevels.ts'
import { IMPORT_BASE } from '../../lib/importBase.ts'
import { ENGINES, engineLabel, isEngineKey } from '../../lib/lifeEngines.ts'
import { isDateKey } from '../../lib/dates.ts'

// Habits import link (EN4): Claude in ~/life writes ~/life/_sync/habits-plan.json
// (new habits and edits to existing ones), scripts/life-habits-link.ts
// validates it and prints `#/habits/import?d=<base64url(UTF-8 JSON)>`, and the
// /habits/import screen previews it and applies only on an explicit tap (via
// habitsPlanApply.ts). Copies the streaks link (streaksLink.ts). Pure: no
// React, no Dexie, loadable by plain node.
//
// Plan JSON: { asOf?: 'YYYY-MM-DD', habits: [{ name, emoji?, ...fields }] }
// where fields are HabitDetails (src/lib/habitSync.ts). A row matches an
// existing, non-archived habit by name (trimmed, case-insensitive): then only
// the fields present change ("" or null clears one); otherwise it is a new
// habit and `emoji` is required. Invalid values are reported, never clipped.
//
// Renames: `renamedFrom: "<old name>"` matches the live habit of that old name
// and gives it `name`, keeping its id, checks and history (the change lands in
// its history like any import edit). If no live habit has the old name but one
// already has the new name, the rename is done and the row is a normal update
// (so leaving `renamedFrom` in the file is harmless). Neither name live: an
// invalid row, never a new habit. Both live: invalid (two habits would match).
//
// Removals (2026-12-20): `action: "archive"` or `"delete"` on a row with only
// the name acts on the live habit of that name. "delete" is for a habit made by
// mistake: one that already has check-offs is archived instead (decided when it
// is applied, habitsPlanApply.ts), so an import can never erase history.
//
// Levels (HB1): `minimo` / `pieno` = { value, unit, text? } (value > 0, max
// MAX_LEVEL_VALUE; unit max MAX_LEVEL_UNIT_LENGTH; text max MAX_TEXT_LENGTH).
// The text is the old `floor` / `normal` words (one source): it lands there,
// and giving both with different words is an error. null clears the measure
// only (the words stay unless floor / normal is null too).
// HB1c: `minimo` may carry `scope` 'taps' (taps a day, multi-tap habits; meal
// entries a day, meal-diary habits), 'week' (done days a week, weekly habits)
// or 'pct' (% over budget, money habits) with a whole-number value; see
// habitLevels.ts. Whether it fits the habit's perDay / target is not checked
// here: a Minimo that does not fit is ignored and the Habits page asks for it.
// HB1d: with scope 'taps', `weekDays` (a whole number 1-6) is the days-a-week
// Minimo of a multi-tap habit with a weekly target below 7 (both Minimi).
// Example: { value: 2, unit: "tocchi", scope: "taps", weekDays: 2 }.
// UP1: with no scope (a quantity), `weekDays` is the days-a-week Minimo of a
// weekly habit with a Pieno quantity a day ('qty-week'), e.g. minimo
// { value: 5000, unit: "passi", weekDays: 2 } + pieno { value: 10000, unit: "passi" }.

/** The HabitDetails keys a plan row may carry, in display order. */
export const DETAIL_KEYS = [
  'engine',
  'kind',
  'direction',
  'target',
  'perDay',
  'grace',
  'graceScope',
  'social',
  'anchor',
  'normal',
  'pieno',
  'floor',
  'minimo',
  'why',
  'cycleStart',
  'cycleEnd',
  'verdict',
  'measure',
  'measureLimits',
  'measureMoney',
  'measureMealMin',
  'measureSport',
] as const satisfies readonly (keyof Habit)[]

export type DetailKey = (typeof DETAIL_KEYS)[number]
export type Details = Partial<Pick<Habit, DetailKey>>

/** One plan row: null (or "" for text) on a detail = clear it on an update. */
export type HabitPlanAction = 'archive' | 'delete'
export type HabitPlanItem = { name: string; emoji?: string; renamedFrom?: string; action?: HabitPlanAction } & {
  [K in DetailKey]?: Habit[K] | null
}

export interface HabitsPlan {
  asOf?: string
  habits: HabitPlanItem[]
}

export const HABITS_PLAN_MAX = 30
/** Longest `d` the import screen accepts (and the script will print). */
export const HABITS_LINK_MAX_PARAM = 20_000

const TEXT_KEYS = ['anchor', 'normal', 'floor', 'why'] as const
const ENUMS = {
  kind: ['forever', 'experiment'],
  direction: ['do', 'avoid'],
  graceScope: ['day', 'week'],
  social: ['person', 'alone'],
  verdict: ['up', 'stay', 'down', 'closed'],
  measure: ['app-limits', 'money', 'meal-diary', 'sessions', 'chat-reach'],
  measureSport: ['climb', 'run'],
} as const
const INTS = {
  target: [1, MAX_TARGET],
  perDay: [1, MAX_PER_DAY],
  grace: [0, MAX_GRACE],
  measureMealMin: [1, MAX_MEAL_MIN],
} as const

/** The match key of a habit name: trimmed, case-insensitive. */
export function nameKey(name: string): string {
  return name.trim().toLocaleLowerCase()
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function validateItem(raw: unknown, p: string, err: (m: string) => void): HabitPlanItem | null {
  if (!isObj(raw)) {
    err(`${p} must be an object`)
    return null
  }
  const allowed = new Set<string>(['name', 'emoji', 'renamedFrom', 'action', ...DETAIL_KEYS])
  for (const k of Object.keys(raw)) if (!allowed.has(k)) err(`${p}.${k} is not a habit field`)

  const item: HabitPlanItem = { name: '' }
  if (typeof raw.name !== 'string' || !raw.name.trim()) err(`${p}.name is required`)
  else if (raw.name.trim().length > MAX_NAME_LENGTH)
    err(`${p}.name is too long (${raw.name.trim().length} characters, max ${MAX_NAME_LENGTH})`)
  else item.name = raw.name.trim()
  const n = item.name ? `${p} "${item.name}"` : p

  if (raw.action !== undefined) {
    if (raw.action !== 'archive' && raw.action !== 'delete') err(`${n}.action must be archive or delete`)
    else if (Object.keys(raw).some((k) => k !== 'name' && k !== 'action'))
      err(`${n}: a row with an action takes only the name`)
    else item.action = raw.action
    return item
  }

  if (raw.renamedFrom !== undefined) {
    const old = typeof raw.renamedFrom === 'string' ? raw.renamedFrom.trim() : ''
    if (!old) err(`${n}.renamedFrom must be the habit's current name`)
    else if (old.length > MAX_NAME_LENGTH)
      err(`${n}.renamedFrom is too long (${old.length} characters, max ${MAX_NAME_LENGTH})`)
    else if (item.name && nameKey(old) === nameKey(item.name))
      err(`${n}.renamedFrom is the same name (a change of case alone needs no renamedFrom)`)
    else item.renamedFrom = old
  }

  if (raw.emoji !== undefined) {
    const e = typeof raw.emoji === 'string' ? raw.emoji.trim() : null
    if (!e) err(`${n}.emoji must be a non-empty string (leave it out to keep the current one)`)
    else if (e.length > MAX_EMOJI_LENGTH || clipEmoji(e) !== e)
      err(`${n}.emoji is too long (max ${MAX_EMOJI_LENGTH} UTF-16 units, one emoji)`)
    else item.emoji = e
  }

  for (const k of TEXT_KEYS) {
    const v = raw[k]
    if (v === undefined) continue
    if (v === null) item[k] = null
    else if (typeof v !== 'string') err(`${n}.${k} must be a string`)
    else if (v.trim().length > MAX_TEXT_LENGTH)
      err(`${n}.${k} is too long (${v.trim().length} characters, max ${MAX_TEXT_LENGTH})`)
    else item[k] = v.trim() || null
  }
  for (const [k, values] of Object.entries(ENUMS) as [keyof typeof ENUMS, readonly string[]][]) {
    const v = raw[k]
    if (v === undefined) continue
    if (v === null) item[k] = null
    else if (typeof v === 'string' && values.includes(v)) (item as Record<string, unknown>)[k] = v
    else err(`${n}.${k} must be one of ${values.join(', ')}`)
  }
  for (const [k, [min, max]] of Object.entries(INTS) as [keyof typeof INTS, readonly [number, number]][]) {
    const v = raw[k]
    if (v === undefined) continue
    if (v === null) item[k] = null
    else if (Number.isInteger(v) && (v as number) >= min && (v as number) <= max) item[k] = v as number
    else err(`${n}.${k} must be an integer ${min}–${max}`)
  }
  if (raw.engine !== undefined) {
    if (raw.engine === null) item.engine = null
    else if (isEngineKey(raw.engine)) item.engine = raw.engine
    else err(`${n}.engine must be one of ${ENGINES.map((e) => e.key).join(', ')}`)
  }
  for (const k of ['cycleStart', 'cycleEnd'] as const) {
    const v = raw[k]
    if (v === undefined) continue
    if (v === null || v === '') item[k] = null
    else if (isDateKey(v)) item[k] = v
    else err(`${n}.${k} must be YYYY-MM-DD`)
  }
  if (item.cycleStart && item.cycleEnd && item.cycleEnd < item.cycleStart)
    err(`${n}.cycleEnd (${item.cycleEnd}) is before cycleStart (${item.cycleStart})`)
  for (const [k, textKey] of [
    ['minimo', 'floor'],
    ['pieno', 'normal'],
  ] as const) {
    const v = raw[k]
    if (v === undefined) continue
    if (v === null) {
      item[k] = null
      continue
    }
    const level = validateLevel(v, `${n}.${k}`, err, k === 'minimo')
    if (!level) continue
    item[k] = {
      value: level.value,
      unit: level.unit,
      ...(level.scope ? { scope: level.scope } : {}),
      ...(level.weekDays !== undefined ? { weekDays: level.weekDays } : {}),
    }
    if (level.text !== undefined) {
      const other = item[textKey]
      if (other !== undefined && other !== null && other !== level.text)
        err(`${n}.${k}.text and ${n}.${textKey} differ: give the words once`)
      else item[textKey] = level.text
    }
  }
  if (raw.measureLimits !== undefined) {
    const limits = validateLimits(raw.measureLimits, `${n}.measureLimits`, err)
    if (limits !== undefined) item.measureLimits = limits
  }
  if (raw.measureMoney !== undefined) {
    const money = validateMoney(raw.measureMoney, `${n}.measureMoney`, err)
    if (money !== undefined) item.measureMoney = money
  }
  if (item.measure === 'meal-diary' || item.measure === 'sessions' || item.measure === 'chat-reach') {
    if (item.direction === 'avoid')
      err(`${n}: measure "${item.measure}" marks a habit to do, so direction must be do (or left out)`)
  } else if (item.measure && item.direction === 'do')
    err(`${n}: measure "${item.measure}" counts slips, so direction must be avoid (or left out)`)
  return item
}

/** A level: { value, unit, text? } with value a number > 0 (max MAX_LEVEL_VALUE, 2 decimals), unit a short
 *  string (may be empty), text the words (max MAX_TEXT_LENGTH). */
function validateLevel(
  v: unknown,
  p: string,
  err: (m: string) => void,
  allowScope = false,
): { value: number; unit: string; scope?: 'taps' | 'week' | 'pct'; weekDays?: number; text?: string } | undefined {
  if (!isObj(v)) {
    err(`${p} must be an object { value, unit, text? } (or null to clear)`)
    return undefined
  }
  let ok = true
  for (const k of Object.keys(v))
    if (k !== 'value' && k !== 'unit' && k !== 'text' && !(allowScope && (k === 'scope' || k === 'weekDays'))) {
      err(`${p}.${k} is not a level field`)
      ok = false
    }
  const value = v.value
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value <= 0 ||
    value > MAX_LEVEL_VALUE ||
    Math.round(value * 100) !== value * 100
  ) {
    err(`${p}.value must be a number above 0, at most ${MAX_LEVEL_VALUE}, with at most 2 decimals`)
    ok = false
  }
  const unit = v.unit === undefined ? '' : typeof v.unit === 'string' ? v.unit.trim() : null
  if (unit === null) {
    err(`${p}.unit must be a string`)
    ok = false
  } else if (unit.length > MAX_LEVEL_UNIT_LENGTH) {
    err(`${p}.unit is too long (${unit.length} characters, max ${MAX_LEVEL_UNIT_LENGTH})`)
    ok = false
  }
  let text: string | undefined
  if (v.text !== undefined && v.text !== null) {
    if (typeof v.text !== 'string') {
      err(`${p}.text must be a string`)
      ok = false
    } else if (v.text.trim().length > MAX_TEXT_LENGTH) {
      err(`${p}.text is too long (${v.text.trim().length} characters, max ${MAX_TEXT_LENGTH})`)
      ok = false
    } else text = v.text.trim() || undefined
  }
  const scope = v.scope
  if (scope !== undefined && scope !== 'taps' && scope !== 'week' && scope !== 'pct') {
    err(`${p}.scope must be "taps", "week" or "pct"`)
    ok = false
  } else if (scope !== undefined && !Number.isInteger(value)) {
    err(`${p}.value must be a whole number with scope "${scope}"`)
    ok = false
  }
  const weekDays = v.weekDays
  if (weekDays !== undefined && weekDays !== null) {
    if (scope !== undefined && scope !== 'taps') {
      err(`${p}.weekDays needs scope "taps" or no scope (a habit with a weekly target)`)
      ok = false
    } else if (typeof weekDays !== 'number' || !Number.isInteger(weekDays) || weekDays < 1 || weekDays > 6) {
      err(`${p}.weekDays must be a whole number from 1 to 6`)
      ok = false
    }
  }
  if (!ok) return undefined
  return {
    value: value as number,
    unit: unit ?? '',
    ...(scope === 'taps' || scope === 'week' || scope === 'pct' ? { scope } : {}),
    ...(typeof weekDays === 'number' ? { weekDays } : {}),
    ...(text !== undefined ? { text } : {}),
  }
}

/** measureLimits: null (clear) or 1-MAX_MEASURE_LIMITS rows of { app, minutes } (daily minutes), apps distinct. */
function validateLimits(
  v: unknown,
  p: string,
  err: (m: string) => void,
): { app: string; minutes: number }[] | null | undefined {
  if (v === null) return null
  if (!Array.isArray(v) || v.length === 0) {
    err(`${p} must be a non-empty array of { app, minutes } (or null to clear)`)
    return undefined
  }
  if (v.length > MAX_MEASURE_LIMITS) {
    err(`${p} has ${v.length} apps (max ${MAX_MEASURE_LIMITS})`)
    return undefined
  }
  const out: { app: string; minutes: number }[] = []
  const seen = new Set<string>()
  let ok = true
  v.forEach((r, i) => {
    const q = `${p}[${i}]`
    if (!isObj(r)) {
      err(`${q} must be an object { app, minutes }`)
      ok = false
      return
    }
    for (const k of Object.keys(r)) if (k !== 'app' && k !== 'minutes') err(`${q}.${k} is not a limit field`)
    const app = typeof r.app === 'string' ? r.app.trim() : ''
    if (!app) err(`${q}.app is required`)
    else if (app.length > MAX_LIMIT_APP_LENGTH) err(`${q}.app is too long (max ${MAX_LIMIT_APP_LENGTH})`)
    else if (seen.has(app.toLowerCase())) err(`${q}.app "${app}" is listed twice`)
    const m = r.minutes
    const minutesOk = Number.isInteger(m) && (m as number) >= 1 && (m as number) <= MAX_LIMIT_MINUTES
    if (!minutesOk) err(`${q}.minutes must be an integer 1–${MAX_LIMIT_MINUTES} (daily limit)`)
    if (!app || app.length > MAX_LIMIT_APP_LENGTH || seen.has(app.toLowerCase()) || !minutesOk) {
      ok = false
      return
    }
    seen.add(app.toLowerCase())
    out.push({ app, minutes: m as number })
  })
  return ok ? out : undefined
}

/** measureMoney: null (clear) or 1-MAX_MONEY_LIMITS rows of { category, monthly } (monthly: integer cents >= 1,
 *  or null = the Soldi budget), categories distinct. */
function validateMoney(
  v: unknown,
  p: string,
  err: (m: string) => void,
): { category: string; monthly: number | null }[] | null | undefined {
  if (v === null) return null
  if (!Array.isArray(v) || v.length === 0) {
    err(`${p} must be a non-empty array of { category, monthly } (or null to clear)`)
    return undefined
  }
  if (v.length > MAX_MONEY_LIMITS) {
    err(`${p} has ${v.length} categories (max ${MAX_MONEY_LIMITS})`)
    return undefined
  }
  const out: { category: string; monthly: number | null }[] = []
  const seen = new Set<string>()
  let ok = true
  v.forEach((r, i) => {
    const q = `${p}[${i}]`
    if (!isObj(r)) {
      err(`${q} must be an object { category, monthly }`)
      ok = false
      return
    }
    for (const k of Object.keys(r)) if (k !== 'category' && k !== 'monthly') err(`${q}.${k} is not a money field`)
    const category = typeof r.category === 'string' ? r.category.trim() : ''
    const nameOk = !!category && category.length <= MAX_MONEY_CATEGORY_LENGTH && !seen.has(category.toLowerCase())
    if (!category) err(`${q}.category is required`)
    else if (category.length > MAX_MONEY_CATEGORY_LENGTH)
      err(`${q}.category is too long (max ${MAX_MONEY_CATEGORY_LENGTH})`)
    else if (seen.has(category.toLowerCase())) err(`${q}.category "${category}" is listed twice`)
    const m = r.monthly
    const monthlyOk =
      m === null ||
      m === undefined ||
      (Number.isInteger(m) && (m as number) >= 1 && (m as number) <= MAX_MONEY_MONTHLY_CENTS)
    if (!monthlyOk) err(`${q}.monthly must be integer cents 1–${MAX_MONEY_MONTHLY_CENTS}, or null for the Soldi budget`)
    if (!nameOk || !monthlyOk) {
      ok = false
      return
    }
    seen.add(category.toLowerCase())
    out.push({ category, monthly: m === undefined || m === null ? null : (m as number) })
  })
  return ok ? out : undefined
}

/** Validate a habits plan (the script's input, and the link's payload). */
export function parseHabitsPlanJson(text: string): { ok: true; plan: HabitsPlan } | { ok: false; errors: string[] } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['Not valid JSON'] }
  }
  const errors: string[] = []
  const err = (m: string) => errors.push(m)
  if (!isObj(raw)) return { ok: false, errors: ['The plan must be an object with a "habits" array'] }
  for (const k of Object.keys(raw)) if (k !== 'asOf' && k !== 'habits') err(`${k} is not a plan field`)
  const plan: HabitsPlan = { habits: [] }
  if (raw.asOf !== undefined) {
    if (isDateKey(raw.asOf)) plan.asOf = raw.asOf
    else err('asOf must be YYYY-MM-DD')
  }
  if (!Array.isArray(raw.habits)) err('habits must be an array')
  else if (raw.habits.length === 0) err('habits is empty')
  else if (raw.habits.length > HABITS_PLAN_MAX) err(`habits has ${raw.habits.length} rows (max ${HABITS_PLAN_MAX})`)
  else {
    const seen = new Map<string, string>()
    raw.habits.forEach((h, i) => {
      const item = validateItem(h, `habits[${i}]`, err)
      if (!item?.name) return
      for (const name of item.renamedFrom ? [item.name, item.renamedFrom] : [item.name]) {
        const other = seen.get(nameKey(name))
        if (other !== undefined) err(`habits: "${other}" and "${name}" are the same habit (names match)`)
        else seen.set(nameKey(name), name)
      }
      plan.habits.push(item)
    })
  }
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, plan }
}

// --- Link ---------------------------------------------------------------------

/** `${base}#/habits/import?d=<base64url(UTF-8 JSON)>`. */
export function encodeHabitsLink(plan: HabitsPlan, base: string = IMPORT_BASE): string {
  const d = toBase64Url(new TextEncoder().encode(JSON.stringify(plan)))
  return `${base}#/habits/import?d=${d}`
}

export function decodeHabitsParam(d: string): { ok: true; text: string } | { ok: false; errors: string[] } {
  return decodeLinkParam(d)
}

// --- Preview: match by name, merge, diff ---------------------------------------

export interface FieldChange {
  field: 'name' | 'emoji' | DetailKey
  before: string
  after: string
}

export type ImportRow =
  | { kind: 'create'; key: string; name: string; emoji: string; details: Details; fields: FieldChange[] }
  | {
      kind: 'update'
      key: string
      habit: Habit
      name: string
      emoji: string
      /** The habit's details with the plan merged on top: pass ALL of them to updateHabit. */
      details: Details
      changes: FieldChange[]
    }
  | { kind: 'remove'; key: string; habit: Habit; action: HabitPlanAction }
  | { kind: 'same'; key: string; habit: Habit }
  | { kind: 'invalid'; key: string; name: string; errors: string[] }

export const FIELD_LABELS: Record<FieldChange['field'], string> = {
  name: 'Name',
  emoji: 'Emoji',
  engine: 'Engine',
  kind: 'Kind',
  direction: 'Direction',
  target: 'Times per week',
  perDay: 'Taps per day',
  grace: 'Grace',
  graceScope: 'Grace per',
  social: 'Social',
  anchor: 'Anchor',
  normal: 'Normal',
  pieno: 'Pieno',
  floor: 'Floor',
  minimo: 'Minimo',
  why: 'Why',
  cycleStart: 'Cycle start',
  cycleEnd: 'Cycle end',
  verdict: 'Verdict',
  measure: 'Verification',
  measureLimits: 'App limits (min/day)',
  measureMoney: 'Spending limits (€/month)',
  measureMealMin: 'Meal entries a day (min)',
  measureSport: 'Sport (Notion sessions)',
}

/** How a field value reads in the preview ("—" when unset). */
export function showValue(field: FieldChange['field'], v: unknown): string {
  if (v === undefined || v === null || v === '') return '—'
  if (field === 'measureLimits' && Array.isArray(v))
    return (v as { app: string; minutes: number }[]).map((l) => `${l.app} ${l.minutes}`).join(', ') || '—'
  if (field === 'measureMoney' && Array.isArray(v))
    return (
      (v as { category: string; monthly: number | null }[])
        .map((l) => `${l.category} ${l.monthly === null ? 'budget' : `€${l.monthly / 100}`}`)
        .join(', ') || '—'
    )
  if ((field === 'minimo' || field === 'pieno') && typeof v === 'object' && 'value' in v) {
    const l = v as { value: number; unit?: string; scope?: string; weekDays?: number }
    if (l.scope === 'taps')
      return `${tapsText(l.value)} al giorno${l.weekDays ? `, ${daysText(l.weekDays)} a settimana` : ''}`
    if (l.scope === 'week') return `${daysText(l.value)} a settimana`
    if (l.scope === 'pct') return `fino a +${l.value}% sul budget`
    return `${formatQty(l.value, l.unit)}${l.weekDays ? `, ${daysText(l.weekDays)} a settimana` : ''}`
  }
  if (field === 'engine' && isEngineKey(v)) return engineLabel(v)
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v)
}

/** The details a habit carries now (only the plan-editable keys). */
export function detailsOf(h: Habit): Details {
  const d: Details = {}
  for (const k of DETAIL_KEYS) if (h[k] !== undefined) (d as Record<string, unknown>)[k] = h[k]
  return d
}

function planDetails(item: HabitPlanItem): Details {
  const d: Details = {}
  for (const k of DETAIL_KEYS) {
    const v = item[k]
    if (v !== undefined && v !== null && v !== '') (d as Record<string, unknown>)[k] = v
  }
  if (d.measure === 'meal-diary' || d.measure === 'sessions' || d.measure === 'chat-reach') d.direction = 'do'
  else if (d.measure) d.direction = 'avoid'
  return d
}

/** Values equal for the diff (the limits list by content, not identity). */
function sameValue(a: unknown, b: unknown): boolean {
  return (
    a === b ||
    (typeof a === 'object' &&
      a !== null &&
      typeof b === 'object' &&
      b !== null &&
      JSON.stringify(a) === JSON.stringify(b))
  )
}

/** The measure fields as merged must make sense: app-limits needs limits, money needs categories, both a
 *  habit to avoid; meal-diary is a habit to do (measureMealMin optional, only with it). Mutates `d` to set direction avoid when measured (the writer forces it too; the preview
 *  then shows it) and to drop the other kind's list (a habit has one measure). */
function measureErrors(d: Details): string[] {
  if (d.measure === 'app-limits') {
    if (!d.measureLimits?.length) return ['measure "app-limits" needs measureLimits (at least one app)']
    if (d.direction === 'do') return ['measure "app-limits" counts slips, so direction must be avoid']
    d.direction = 'avoid'
    delete d.measureMoney
    delete d.measureMealMin
    delete d.measureSport
    return []
  }
  if (d.measure === 'money') {
    if (!d.measureMoney?.length) return ['measure "money" needs measureMoney (at least one category)']
    if (d.direction === 'do') return ['measure "money" counts slips, so direction must be avoid']
    d.direction = 'avoid'
    delete d.measureLimits
    delete d.measureMealMin
    delete d.measureSport
    return []
  }
  if (d.measure === 'meal-diary') {
    // A habit to do, ticked by the meal diary; any weekly target. measureMealMin unset = 1.
    if (d.direction === 'avoid') return ['measure "meal-diary" ticks a habit to do, so direction must be do']
    d.direction = 'do'
    delete d.measureLimits
    delete d.measureMoney
    return []
  }
  if (d.measure === 'sessions' || d.measure === 'chat-reach') {
    // HB-AUTO2: habits to do, marked from life_auto_days. Sessions need their sport; chat-reach keeps its Pieno
    // in measureMealMin (people a day).
    if (d.direction === 'avoid') return [`measure "${d.measure}" marks a habit to do, so direction must be do`]
    if (d.measure === 'sessions' && !d.measureSport) return ['measure "sessions" needs measureSport ("climb" or "run")']
    d.direction = 'do'
    delete d.measureLimits
    delete d.measureMoney
    if (d.measure === 'sessions') delete d.measureMealMin
    else delete d.measureSport
    return []
  }
  if (d.measureLimits?.length) return ['measureLimits needs measure "app-limits"']
  if (d.measureMoney?.length) return ['measureMoney needs measure "money"']
  if (d.measureMealMin !== undefined) return ['measureMealMin needs measure "meal-diary"']
  if (d.measureSport !== undefined) return ['measureSport needs measure "sessions"']
  return []
}

/**
 * Compare a plan with the habits on this device. Never writes. A row is
 * `create` (no live habit of that name; emoji required), `update` (the plan
 * merged onto the habit differs), `same` (nothing would change) or `invalid`.
 */
export function planHabitsImport(plan: HabitsPlan, habits: readonly Habit[]): ImportRow[] {
  const live = new Map<string, Habit[]>()
  for (const h of habits) {
    if (h.archivedAt !== undefined) continue
    const k = nameKey(h.name)
    live.set(k, [...(live.get(k) ?? []), h])
  }
  return plan.habits.map((item): ImportRow => {
    const key = nameKey(item.name)
    const byNew = live.get(key) ?? []
    const byOld = item.renamedFrom ? (live.get(nameKey(item.renamedFrom)) ?? []) : []
    if (byOld.length > 0 && byNew.length > 0)
      return {
        kind: 'invalid',
        key,
        name: item.name,
        errors: [`Both "${item.renamedFrom}" and "${item.name}" exist: rename or archive one of them first`],
      }
    const matchName = byOld.length > 0 ? item.renamedFrom! : item.name
    const matches = byOld.length > 0 ? byOld : byNew
    if (matches.length > 1)
      return { kind: 'invalid', key, name: item.name, errors: [`${matches.length} habits are named "${matchName}"`] }
    const habit = matches[0]
    if (item.action)
      return habit
        ? { kind: 'remove', key, habit, action: item.action }
        : { kind: 'invalid', key, name: item.name, errors: [`No active habit is named "${item.name}"`] }
    if (!habit && item.renamedFrom)
      return {
        kind: 'invalid',
        key,
        name: item.name,
        errors: [`No active habit is named "${item.renamedFrom}" or "${item.name}": nothing to rename`],
      }
    if (!habit) {
      if (!item.emoji) return { kind: 'invalid', key, name: item.name, errors: ['A new habit needs an emoji'] }
      const details = planDetails(item)
      if (!hasCycleEnd(details)) delete details.cycleEnd
      const bad = measureErrors(details)
      if (bad.length) return { kind: 'invalid', key, name: item.name, errors: bad }
      const fields: FieldChange[] = DETAIL_KEYS.filter((k) => details[k] !== undefined).map((k) => ({
        field: k,
        before: '—',
        after: showValue(k, details[k]),
      }))
      return { kind: 'create', key, name: item.name, emoji: item.emoji, details, fields }
    }
    const before = detailsOf(habit)
    const details: Details = { ...before }
    for (const k of DETAIL_KEYS) {
      const v = item[k]
      if (v === undefined) continue
      if (v === null || v === '') delete details[k]
      else (details as Record<string, unknown>)[k] = v
    }
    if (!hasCycleEnd(details)) delete details.cycleEnd
    if (details.cycleStart && details.cycleEnd && details.cycleEnd < details.cycleStart)
      return {
        kind: 'invalid',
        key,
        name: item.name,
        errors: [`Cycle end (${details.cycleEnd}) would be before cycle start (${details.cycleStart})`],
      }
    // Clearing the measure clears its limits too (a habit checked by hand has none).
    if (item.measure === null) {
      delete details.measureLimits
      delete details.measureMoney
    }
    // Turning a habit into an app-limits one makes it a habit to avoid, unless the plan says otherwise.
    if (item.measure && item.direction === undefined) details.direction = 'avoid'
    const bad = measureErrors(details)
    if (bad.length) return { kind: 'invalid', key, name: item.name, errors: bad }
    const name = item.name
    const emoji = item.emoji ?? habit.emoji
    const changes: FieldChange[] = []
    if (name !== habit.name) changes.push({ field: 'name', before: habit.name, after: name })
    if (emoji !== habit.emoji) changes.push({ field: 'emoji', before: habit.emoji, after: emoji })
    for (const k of DETAIL_KEYS)
      if (!sameValue(before[k], details[k]))
        changes.push({ field: k, before: showValue(k, before[k]), after: showValue(k, details[k]) })
    if (changes.length === 0) return { kind: 'same', key, habit }
    return { kind: 'update', key, habit, name, emoji, details, changes }
  })
}

// --- Preview view (shared by /habits/import and the import hub) ------------------

export interface HabitsImportView {
  rows: ImportRow[]
  asOf?: string
  /** Active habits the plan does not mention: they stay as they are. */
  untouched: number
}

/** The rows of a plan against the habits on the device, plus how many active habits it leaves alone. */
export function habitsImportView(plan: HabitsPlan, habits: readonly Habit[]): HabitsImportView {
  const rows = planHabitsImport(plan, habits)
  const matched = rows.filter((r) => r.kind === 'update' || r.kind === 'remove' || r.kind === 'same').length
  return {
    rows,
    ...(plan.asOf ? { asOf: plan.asOf } : {}),
    untouched: habits.filter((h) => h.archivedAt === undefined).length - matched,
  }
}

/** Rows applying the whole plan would write (new + changed + removed); 0 = every habit already up to date. */
export function habitsImportWrites(view: HabitsImportView): number {
  return view.rows.filter((r) => r.kind === 'create' || r.kind === 'update' || r.kind === 'remove').length
}

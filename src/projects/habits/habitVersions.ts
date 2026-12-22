// Habit versions (HB-AUTO B, owner 2026-12-14): a change of a habit's rules
// counts from the day it is made; the past stays judged by the rules valid
// then. One table (Dexie habitVersions / Supabase habit_versions) is both the
// timeline the views read and the "Storico modifiche" the habit page shows.
//
// - A version holds `rules`, the snapshot AFTER the change of every field that
//   judges the habit (JUDGED_KEYS) plus the logged ones (LOGGED_KEYS), and
//   `before`, the same snapshot just before it (absent on 'create').
// - DAYS: a day is judged by the latest version whose validFrom <= that day
//   (habitAsOf). A day before the first version uses that version's `before`
//   (its `rules` for a 'create'). No version at all = the current row: every
//   habit made before this feature behaves exactly as it did.
// - WEEKS: a week is judged by the version valid on its Monday, so a mid-week
//   change counts for the whole week only from the next Monday. A month recap
//   judges each week by its Monday and each day by its own day.
// - Name, emoji, the cycle fields (kind, cycleStart, cycleEnd, verdict), anchor,
//   why, social and engine are logged, never applied (LOGGED_KEYS): their changes
//   show in the history, but the current row stays their only source. The last
//   eight are logged from 2026-12-22: older snapshots do not have them.
//
// The views get the versions without new parameters: the readers attach each
// habit's sorted versions to the in-memory habit object under a symbol
// (withHistory / attachHistory). A symbol key is copied by object spread but
// never stored: IndexedDB's structured clone and JSON both skip it, and the
// sync engine maps rows field by field. habitOn(habit, day) reads it back.
// Pure: no React, no Dexie (lib/habitSync.ts imports it for its writes).

import { engineLabel, isEngineKey } from '../../lib/lifeEngines.ts'
import type { Habit, HabitRules, HabitVersion, HabitVersionKind, HabitVersionSource } from '../../lib/db'
import {
  MAX_GRACE,
  MAX_NAME_LENGTH,
  MAX_PER_DAY,
  MAX_TARGET,
  MAX_TEXT_LENGTH,
  cleanLevelTarget,
  cleanLimits,
  cleanMealMin,
  cleanMoneyLimits,
  clipEmoji,
} from '../../lib/habitCaps.ts'
import { isDateKey } from '../../lib/dates.ts'

/** The fields that judge a habit: a version applies exactly these. */
export const JUDGED_KEYS = [
  'direction',
  'target',
  'perDay',
  'grace',
  'graceScope',
  'measure',
  'measureLimits',
  'measureMoney',
  'measureMealMin',
  'measureSport',
  'minimo',
  'pieno',
  'floor',
  'normal',
] as const satisfies readonly (keyof HabitRules)[]

/** Logged from 2026-12-22 (never applied): snapshots written before then lack all of them. */
const FILED_KEYS = [
  'kind',
  'cycleStart',
  'cycleEnd',
  'verdict',
  'engine',
  'why',
  'social',
  'anchor',
] as const satisfies readonly (keyof HabitRules)[]

/** The fields a version logs without ever applying them to the past. */
export const LOGGED_KEYS = ['name', 'emoji', ...FILED_KEYS] as const satisfies readonly (keyof HabitRules)[]

/** Every field a version snapshots: the judged ones plus the logged ones. */
export const RULE_KEYS = [...LOGGED_KEYS, ...JUDGED_KEYS] as const satisfies readonly (keyof HabitRules)[]

// Caps. MUST match the CHECK constraints in supabase/migrations/20261214160000_habit_versions.sql.
export const MAX_VERSION_NOTE_LENGTH = 300
export const MAX_VERSION_CHANGES = 40
export const MAX_CHANGE_LENGTH = 300

export const VERSION_KINDS: readonly HabitVersionKind[] = ['create', 'edit', 'archive', 'unarchive', 'note']
export const VERSION_SOURCES: readonly HabitVersionSource[] = ['form', 'import', 'script', 'ricostruito']

/** The line a create / archive / unarchive row carries (always written, whatever changed). */
export const KIND_LINE: Partial<Record<HabitVersionKind, string>> = {
  create: 'Creata',
  archive: 'Archiviata',
  unarchive: 'Riattivata',
}

// --- Snapshots -------------------------------------------------------------------

const copy = <V>(v: V): V => (v !== null && typeof v === 'object' ? (JSON.parse(JSON.stringify(v)) as V) : v)

/** The rules snapshot of a habit (or a partial one): every RULE_KEYS field that is set, deep-copied. */
export function rulesOf(h: Partial<Habit> | HabitRules): HabitRules {
  const out: Record<string, unknown> = {}
  for (const k of RULE_KEYS) {
    const v = (h as Record<string, unknown>)[k]
    if (v !== undefined && v !== null) out[k] = copy(v)
  }
  return out as HabitRules
}

const int = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined)

/** A stored or imported snapshot, cleaned like the habit row's own fields; unknown keys dropped. Pure. */
export function cleanRules(raw: unknown): HabitRules {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const r = raw as Record<string, unknown>
  const out: HabitRules = {}
  const name = text(r.name, MAX_NAME_LENGTH)
  if (name) out.name = name
  const emoji = typeof r.emoji === 'string' ? clipEmoji(r.emoji) : ''
  if (emoji) out.emoji = emoji
  if (r.direction === 'do' || r.direction === 'avoid') out.direction = r.direction
  const target = int(r.target, 1, MAX_TARGET)
  if (target !== undefined) out.target = target
  const perDay = int(r.perDay, 1, MAX_PER_DAY)
  if (perDay !== undefined) out.perDay = perDay
  const grace = int(r.grace, 0, MAX_GRACE)
  if (grace !== undefined) out.grace = grace
  if (r.graceScope === 'day' || r.graceScope === 'week') out.graceScope = r.graceScope
  if (
    r.measure === 'app-limits' ||
    r.measure === 'money' ||
    r.measure === 'meal-diary' ||
    r.measure === 'sessions' ||
    r.measure === 'chat-reach'
  )
    out.measure = r.measure
  if (r.measureSport === 'climb' || r.measureSport === 'run') out.measureSport = r.measureSport
  if (r.measureLimits !== undefined) {
    const l = cleanLimits(r.measureLimits)
    if (l.length) out.measureLimits = l
  }
  if (r.measureMoney !== undefined) {
    const m = cleanMoneyLimits(r.measureMoney)
    if (m.length) out.measureMoney = m
  }
  if (r.measureMealMin !== undefined && r.measureMealMin !== null) out.measureMealMin = cleanMealMin(r.measureMealMin)
  const minimo = cleanLevelTarget(r.minimo)
  if (minimo) out.minimo = minimo
  const pieno = cleanLevelTarget(r.pieno)
  if (pieno) out.pieno = pieno
  const floor = text(r.floor, MAX_TEXT_LENGTH)
  if (floor) out.floor = floor
  const normal = text(r.normal, MAX_TEXT_LENGTH)
  if (normal) out.normal = normal
  if (r.kind === 'forever' || r.kind === 'experiment') out.kind = r.kind
  if (isDateKey(r.cycleStart)) out.cycleStart = r.cycleStart
  if (isDateKey(r.cycleEnd)) out.cycleEnd = r.cycleEnd
  if (r.verdict === 'up' || r.verdict === 'stay' || r.verdict === 'down' || r.verdict === 'closed')
    out.verdict = r.verdict
  if (isEngineKey(r.engine)) out.engine = r.engine
  const why = text(r.why, MAX_TEXT_LENGTH)
  if (why) out.why = why
  if (r.social === 'person' || r.social === 'alone') out.social = r.social
  const anchor = text(r.anchor, MAX_TEXT_LENGTH)
  if (anchor) out.anchor = anchor
  return out
}

// --- Change lines ----------------------------------------------------------------

const DASH = '—'
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

function measureText(m: HabitRules['measure']): string {
  if (m === 'app-limits') return 'automatica (minuti misurati)'
  if (m === 'meal-diary') return 'automatica (diario pasti)'
  if (m === 'money') return 'verificata con Soldi'
  if (m === 'sessions') return 'automatica (sessioni Notion)'
  if (m === 'chat-reach') return 'automatica (chat)'
  return 'a mano'
}

function levelValueText(l: HabitRules['minimo']): string {
  if (!l) return DASH
  if (l.scope === 'taps')
    return `${l.value} ${plural(l.value, 'tocco', 'tocchi')} al giorno${l.weekDays ? `, ${l.weekDays} ${plural(l.weekDays, 'giorno', 'giorni')} a settimana` : ''}`
  if (l.scope === 'week') return `${l.value} ${plural(l.value, 'giorno', 'giorni')} a settimana`
  if (l.scope === 'pct') return `+${l.value}% sul budget`
  const v = Number.isInteger(l.value) ? String(l.value) : String(Math.round(l.value * 100) / 100)
  const days = l.weekDays ? `, ${l.weekDays} ${plural(l.weekDays, 'giorno', 'giorni')} a settimana` : ''
  return `${l.unit ? `${v} ${l.unit}` : v}${days}`
}

const euro = (cents: number | null) => (cents === null ? 'budget Soldi' : `€${Math.round(cents) / 100}`)
const plain = (s: string | undefined) => s?.trim() || DASH
/** A long text, clipped so that both sides of "prima → dopo" fit in one line (MAX_CHANGE_LENGTH). */
const clipped = (s: string | undefined) => {
  const t = plain(s)
  return t.length > 130 ? `${t.slice(0, 129)}…` : t
}
const dateText = (day: string | undefined) => (day ? versionDate(day) : DASH)
const VERDICT_TEXT = { up: 'su', stay: 'resta', down: 'giù', closed: 'chiusa' } as const
const SOCIAL_TEXT = { person: 'con una persona', alone: 'da solo' } as const

/** "Etichetta: prima → dopo", or nothing when the two read the same. */
function line(out: string[], label: string, before: string, after: string): void {
  if (before !== after) out.push(`${label}: ${before} → ${after}`)
}

/** The grace as words: "2 estensioni al giorno", "1 scivolone a settimana". */
function graceUnit(r: HabitRules, n: number): string {
  const noun = r.measure === 'app-limits' ? plural(n, 'estensione', 'estensioni') : plural(n, 'scivolone', 'scivoloni')
  return `${noun} ${r.graceScope === 'day' ? 'al giorno' : 'a settimana'}`
}

/**
 * The plain Italian lines between two snapshots, in a fixed order: "Tolleranza: 2 → 4 estensioni al giorno",
 * "Limite App A: 15' → 30'", "Spunta: a mano → automatica (minuti misurati)". Defaults count as their value
 * (no perDay = 1, no target = 7, no grace = 0), so a save that only writes a default adds nothing. Empty =
 * no field of the snapshot changed. Pure.
 */
export function habitChangeLines(before: HabitRules | null | undefined, after: HabitRules): string[] {
  const b = before ?? {}
  const a = after
  const out: string[] = []
  line(out, 'Nome', plain(b.name), plain(a.name))
  line(out, 'Emoji', plain(b.emoji), plain(a.emoji))
  const dir = (r: HabitRules) => (r.direction === 'avoid' ? 'da evitare' : 'da fare')
  line(out, 'Tipo', dir(b), dir(a))
  line(out, 'Spunta', measureText(b.measure), measureText(a.measure))
  line(out, 'Volte a settimana', String(b.target ?? 7), String(a.target ?? 7))
  line(out, 'Tocchi al giorno', String(b.perDay ?? 1), String(a.perDay ?? 1))
  if (b.direction === 'avoid' || a.direction === 'avoid') {
    const gb = b.grace ?? 0
    const ga = a.grace ?? 0
    const ub = graceUnit(b, ga)
    const ua = graceUnit(a, ga)
    if (gb !== ga || ub !== ua)
      out.push(ub === ua ? `Tolleranza: ${gb} → ${ga} ${ua}` : `Tolleranza: ${gb} ${graceUnit(b, gb)} → ${ga} ${ua}`)
  }
  // App limits, app by app (case-insensitive), in the order they appear (after first, then the removed ones).
  const apps = (r: HabitRules) =>
    new Map((r.measure === 'app-limits' ? (r.measureLimits ?? []) : []).map((l) => [l.app.toLowerCase(), l]))
  const la = apps(a)
  const lb = apps(b)
  for (const [k, l] of [...la, ...[...lb].filter(([k]) => !la.has(k))]) {
    const was = lb.get(k)
    const now = la.get(k)
    line(out, `Limite ${l.app}`, was ? `${was.minutes}'` : DASH, now ? `${now.minutes}'` : 'tolto')
  }
  const cats = (r: HabitRules) =>
    new Map((r.measure === 'money' ? (r.measureMoney ?? []) : []).map((l) => [l.category.toLowerCase(), l]))
  const ca = cats(a)
  const cb = cats(b)
  for (const [k, l] of [...ca, ...[...cb].filter(([k]) => !ca.has(k))]) {
    const was = cb.get(k)
    const now = ca.get(k)
    line(out, `Limite spesa ${l.category}`, was ? euro(was.monthly) : DASH, now ? euro(now.monthly) : 'tolto')
  }
  if (b.measure === 'meal-diary' && a.measure === 'meal-diary')
    line(out, 'Voci nel diario al giorno', String(b.measureMealMin ?? 1), String(a.measureMealMin ?? 1))
  else if (a.measure === 'meal-diary' && (a.measureMealMin ?? 1) !== 1)
    out.push(`Voci nel diario al giorno: ${DASH} → ${a.measureMealMin}`)
  // HB-AUTO2: the sport of a sessions habit, the people a day of a chat-reach one (Pieno, in measureMealMin).
  const sport = (r: HabitRules) =>
    r.measure === 'sessions'
      ? r.measureSport === 'run'
        ? 'corsa'
        : r.measureSport === 'climb'
          ? 'arrampicata'
          : DASH
      : DASH
  line(out, 'Sport', sport(b), sport(a))
  const people = (r: HabitRules) => (r.measure === 'chat-reach' ? String(r.measureMealMin ?? 4) : DASH)
  line(out, 'Persone al giorno (Pieno)', people(b), people(a))
  line(out, 'Minimo', levelValueText(b.minimo), levelValueText(a.minimo))
  line(out, 'Pieno', levelValueText(b.pieno), levelValueText(a.pieno))
  line(out, 'Minimo (parole)', plain(b.floor), plain(a.floor))
  line(out, 'Pieno (parole)', plain(b.normal), plain(a.normal))
  const cycle = (r: HabitRules) => (r.kind === 'experiment' ? 'esperimento' : 'per sempre')
  line(out, 'Ciclo', cycle(b), cycle(a))
  line(out, 'Inizio ciclo', dateText(b.cycleStart), dateText(a.cycleStart))
  line(out, 'Fine ciclo', dateText(b.cycleEnd), dateText(a.cycleEnd))
  const verdict = (r: HabitRules) => (r.verdict ? VERDICT_TEXT[r.verdict] : DASH)
  line(out, 'Verdetto', verdict(b), verdict(a))
  const engine = (r: HabitRules) => (r.engine ? engineLabel(r.engine) : DASH)
  line(out, 'Engine', engine(b), engine(a))
  // Compared whole, shown clipped: a change past the clip still leaves its line.
  if (plain(b.why) !== plain(a.why)) out.push(`Perché: ${clipped(b.why)} → ${clipped(a.why)}`)
  const social = (r: HabitRules) => (r.social ? SOCIAL_TEXT[r.social] : DASH)
  line(out, 'Con chi', social(b), social(a))
  if (plain(b.anchor) !== plain(a.anchor))
    out.push(
      `${a.direction === 'avoid' ? 'Cosa faccio invece' : 'Ancora'}: ${clipped(b.anchor)} → ${clipped(a.anchor)}`,
    )
  return out.map((l) => l.slice(0, MAX_CHANGE_LENGTH)).slice(0, MAX_VERSION_CHANGES)
}

// --- Timeline --------------------------------------------------------------------

/** Oldest first: by validFrom, then by when the row was last written. */
export function sortVersions(versions: readonly HabitVersion[]): HabitVersion[] {
  return [...versions].sort(
    (x, y) =>
      (x.validFrom < y.validFrom ? -1 : x.validFrom > y.validFrom ? 1 : 0) ||
      x.updatedAt - y.updatedAt ||
      (x.id < y.id ? -1 : x.id > y.id ? 1 : 0),
  )
}

/** Versions by habit id, each list sorted oldest first. */
export function indexVersions(versions: readonly HabitVersion[]): Map<string, HabitVersion[]> {
  const out = new Map<string, HabitVersion[]>()
  for (const v of versions) {
    const list = out.get(v.habitId)
    if (list) list.push(v)
    else out.set(v.habitId, [v])
  }
  for (const [k, list] of out) out.set(k, sortVersions(list))
  return out
}

/** Index of the version valid on `day` in a sorted list; -1 = before the first one. */
function versionIndex(sorted: readonly HabitVersion[], day: string): number {
  for (let i = sorted.length - 1; i >= 0; i--) if (sorted[i]!.validFrom <= day) return i
  return -1
}

/** The rules valid on `day` from a SORTED list; null = no version (the current row decides). */
export function rulesAt(sorted: readonly HabitVersion[] | undefined, day: string): HabitRules | null {
  if (!sorted || sorted.length === 0) return null
  const i = versionIndex(sorted, day)
  if (i >= 0) return sorted[i]!.rules
  const first = sorted[0]!
  return first.before ?? first.rules
}

/** The habit with the judged fields of `rules` (name, emoji and everything else kept). */
export function applyRules<T extends object>(habit: T, rules: HabitRules): T {
  const out = { ...habit } as Record<string, unknown>
  for (const k of JUDGED_KEYS) out[k] = copy(rules[k])
  return out as T
}

/**
 * The habit as it was judged on `day`: the judged fields of the latest version whose validFrom <= day; before
 * the first version, that version's `before` (its `rules` for a 'create'); no version = the habit itself.
 * `versions` must be sorted (sortVersions). Pure.
 */
export function habitAsOf<T extends object>(habit: T, versions: readonly HabitVersion[] | undefined, day: string): T {
  const rules = rulesAt(versions, day)
  return rules ? applyRules(habit, rules) : habit
}

const HISTORY: unique symbol = Symbol.for('dashboard.habitVersions')

type WithHistory = { [HISTORY]?: readonly HabitVersion[] }

/** The habit carrying its versions (sorted here) for every view; the habit itself when it has none. */
export function withHistory<T extends object>(habit: T, versions: readonly HabitVersion[] | undefined): T {
  if (!versions || versions.length === 0) return habit
  return { ...habit, [HISTORY]: sortVersions(versions) }
}

/** The versions attached by withHistory, oldest first; undefined when none. */
export function historyOf(habit: object): readonly HabitVersion[] | undefined {
  return (habit as WithHistory)[HISTORY]
}

/** Every habit with its own versions attached (see withHistory). */
export function attachHistory<T extends { id: string }>(habits: readonly T[], versions: readonly HabitVersion[]): T[] {
  if (versions.length === 0) return [...habits]
  const byHabit = indexVersions(versions)
  return habits.map((h) => withHistory(h, byHabit.get(h.id)))
}

const memo = new WeakMap<object, Map<number, object>>()

/** habitAsOf with the habit's attached versions, memoized per habit object and version (cheap per day). */
export function habitOn<T extends object>(habit: T, day: string): T {
  const sorted = historyOf(habit)
  if (!sorted || sorted.length === 0) return habit
  const i = versionIndex(sorted, day)
  let cache = memo.get(habit)
  if (!cache) memo.set(habit, (cache = new Map()))
  const hit = cache.get(i)
  if (hit) return hit as T
  const out = habitAsOf(habit, sorted, day)
  cache.set(i, out)
  return out
}

/** True when the habit, now or in any of its versions, matches `test` (e.g. was ever automatic). */
export function everHad<T extends object>(habit: T, test: (h: T) => boolean): boolean {
  if (test(habit)) return true
  const sorted = historyOf(habit)
  if (!sorted) return false
  return sorted.some((v) => test(applyRules(habit, v.rules)) || (v.before ? test(applyRules(habit, v.before)) : false))
}

/** True when the rules that judge `day`'s week (its Monday) differ between some of `mondays`. */
export function rulesVary(habit: object, mondays: readonly string[]): boolean {
  const sorted = historyOf(habit)
  if (!sorted || mondays.length < 2) return false
  const first = rulesAt(sorted, mondays[0]!)
  return mondays.some((m) => rulesAt(sorted, m) !== first)
}

// --- Writing (pure planning; lib/habitSync.ts does the write) -------------------

export interface VersionWrite {
  habitId: string
  /** The day the change counts from (today). */
  day: string
  kind: HabitVersionKind
  /** The snapshot before the change (null for a new habit). */
  before: HabitRules | null
  after: HabitRules
  note?: string | undefined
  source: HabitVersionSource
  now: number
  /** A fresh id for a new row. */
  newId: () => string
}

export type VersionPlan = { put: HabitVersion } | { remove: string } | null

/** The day row's `before`, completed from `current` (the habit just before this edit) when that row was
 *  written before FILED_KEYS were logged: else every one of them would read as added today. */
function dayBefore(day: HabitVersion, current: HabitRules): HabitRules {
  const before = day.before ?? {}
  if (FILED_KEYS.some((k) => before[k] !== undefined || day.rules[k] !== undefined)) return before
  return { ...before, ...Object.fromEntries(FILED_KEYS.flatMap((k) => (current[k] ? [[k, current[k]]] : []))) }
}

const cleanNote = (n: string | undefined) => n?.trim().slice(0, MAX_VERSION_NOTE_LENGTH) || undefined

/**
 * What a change writes to the habit's history, given the versions it already has. 'create', 'archive' and
 * 'unarchive' always write their own row. An edit writes only when a field of the snapshot changed
 * (habitChangeLines), or a note was given ('note'); a second edit on the same day merges into that
 * day's edit row: rules = the latest, lines = from the day's first `before` to the last `after` (a field
 * changed back drops out), the newest note kept; nothing left = the row goes. 'create', 'archive' and
 * rebuilt ('ricostruito') rows are never merged into: an edit on the creation day is its own row, later
 * than the 'create' one, so it judges that day. Pure.
 */
export function planVersionWrite(existing: readonly HabitVersion[], w: VersionWrite): VersionPlan {
  const note = cleanNote(w.note)
  const after = rulesOf(w.after)
  const base = {
    habitId: w.habitId,
    validFrom: w.day,
    rules: after,
    source: w.source,
    createdAt: w.now,
    updatedAt: w.now,
  }
  if (w.kind !== 'edit' && w.kind !== 'note') {
    const before = w.kind === 'create' ? undefined : rulesOf(w.before ?? after)
    return {
      put: {
        ...base,
        id: w.newId(),
        kind: w.kind,
        ...(before ? { before } : {}),
        changes: [KIND_LINE[w.kind]!],
        ...(note ? { note } : {}),
      },
    }
  }
  const sameDay = existing.filter((v) => v.habitId === w.habitId && v.validFrom === w.day && v.source !== 'ricostruito')
  const day = sameDay.find((v) => v.kind === 'edit' || v.kind === 'note')
  const current = rulesOf(w.before ?? {})
  const before = day?.before ? dayBefore(day, current) : current
  const lines = habitChangeLines(before, after)
  const keptNote = note ?? day?.note
  if (lines.length === 0 && !keptNote) return day ? { remove: day.id } : null
  const row: HabitVersion = {
    ...base,
    id: day?.id ?? w.newId(),
    kind: lines.length > 0 ? 'edit' : 'note',
    before,
    changes: lines,
    ...(keptNote ? { note: keptNote } : {}),
    createdAt: day?.createdAt ?? w.now,
  }
  return { put: row }
}

// --- Reading for the views and the exports ---------------------------------------

/** The lines a version shows: its changes (Creata / Archiviata / the field lines). */
export function versionLines(v: Pick<HabitVersion, 'changes'>): string[] {
  return v.changes
}

/** The habit's versions whose validFrom falls in [from, to], oldest first. */
export function versionsIn(habit: object, from: string, to: string): HabitVersion[] {
  return (historyOf(habit) ?? []).filter((v) => v.validFrom >= from && v.validFrom <= to)
}

/** "15/12/2026". */
export function versionDate(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`
}

/** One period's changes for the exports: [{ day, lines, note? }], oldest first; [] when none. */
export function periodChanges(
  habit: object,
  from: string,
  to: string,
): { day: string; lines: string[]; note?: string; rebuilt?: true }[] {
  return versionsIn(habit, from, to).map((v) => ({
    day: v.validFrom,
    lines: versionLines(v),
    ...(v.note ? { note: v.note } : {}),
    ...(v.source === 'ricostruito' ? { rebuilt: true as const } : {}),
  }))
}

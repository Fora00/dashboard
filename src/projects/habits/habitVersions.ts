// Habit versions (HB-AUTO B, owner 2026-12-14): a change of a habit's rules
// counts from the day it is made; the past stays judged by the rules valid
// then. One table (Dexie habitVersions / Supabase habit_versions) is both the
// timeline the views read and the "Storico" the habit page shows.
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
  clipEmoji,
} from '../../lib/habitCaps.ts'
import { addDays, dayKey, isDateKey } from '../../lib/dates.ts'

/** The fields that judge a habit: a version applies exactly these. */
export const JUDGED_KEYS = [
  'direction',
  'target',
  'perDay',
  'grace',
  'graceScope',
  'measure',
  'measureLimits',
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
  if (m === 'sessions') return 'automatica (sessioni Notion)'
  if (m === 'chat-reach') return 'automatica (chat)'
  return 'a mano'
}

function levelValueText(l: HabitRules['minimo']): string {
  if (!l) return DASH
  if (l.scope === 'taps')
    return `${l.value} ${plural(l.value, 'tocco', 'tocchi')} al giorno${l.weekDays ? `, ${l.weekDays} ${plural(l.weekDays, 'giorno', 'giorni')} a settimana` : ''}`
  if (l.scope === 'week') return `${l.value} ${plural(l.value, 'giorno', 'giorni')} a settimana`
  const v = Number.isInteger(l.value) ? String(l.value) : String(Math.round(l.value * 100) / 100)
  const days = l.weekDays ? `, ${l.weekDays} ${plural(l.weekDays, 'giorno', 'giorni')} a settimana` : ''
  return `${l.unit ? `${v} ${l.unit}` : v}${days}`
}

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
  return changeLines(before, after, clipped)
    .map((l) => l.slice(0, MAX_CHANGE_LENGTH))
    .slice(0, MAX_VERSION_CHANGES)
}

/** habitChangeLines before the caps; `long` renders the two long texts (why, anchor). */
function changeLines(
  before: HabitRules | null | undefined,
  after: HabitRules,
  long: (s: string | undefined) => string,
): string[] {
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
  if (b.measure === 'meal-diary' && a.measure === 'meal-diary')
    line(out, 'Pasti nel diario al giorno', String(b.measureMealMin ?? 1), String(a.measureMealMin ?? 1))
  else if (a.measure === 'meal-diary' && (a.measureMealMin ?? 1) !== 1)
    out.push(`Pasti nel diario al giorno: ${DASH} → ${a.measureMealMin}`)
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
  if (plain(b.why) !== plain(a.why)) out.push(`Perché: ${long(b.why)} → ${long(a.why)}`)
  const social = (r: HabitRules) => (r.social ? SOCIAL_TEXT[r.social] : DASH)
  line(out, 'Con chi', social(b), social(a))
  if (plain(b.anchor) !== plain(a.anchor))
    out.push(`${a.direction === 'avoid' ? 'Cosa faccio invece' : 'Ancora'}: ${long(b.anchor)} → ${long(a.anchor)}`)
  return out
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

const WAITING: unique symbol = Symbol.for('dashboard.habitWaiting')

/** What a habit shows, besides the judged fields, that also waits for the day of a change. The cycle fields
 *  (kind, cycleStart, cycleEnd, verdict) do not: the current row stays their only source. */
const SHOWN_KEYS = [
  'name',
  'emoji',
  'engine',
  'why',
  'social',
  'anchor',
] as const satisfies readonly (keyof HabitRules)[]

/**
 * The habit as it is on `today`, when a change saved for a later day (habits plan `validFrom`) is waiting: its
 * stored row already holds the new name and rules, the views keep the old ones until that day. The stored values
 * stay readable through waitingOf (the edit form). No change waiting = the habit itself. Needs the versions
 * attached. Pure.
 */
export function shownOn<T extends object>(habit: T, today: string): T {
  const sorted = historyOf(habit)
  const next = sorted?.find((v) => v.validFrom > today)
  if (!next?.before) return habit
  const out = { ...habitAsOf(habit, sorted, today), [WAITING]: habit } as Record<PropertyKey, unknown>
  // An edit made by hand while the change waits has its own row, newer than the waiting one (habitWaiting.ts).
  const now = sorted!.findLast((v) => v.validFrom <= today && v.source !== 'ricostruito')
  const names = now && now.updatedAt > next.updatedAt ? now.rules : next.before
  for (const k of SHOWN_KEYS) out[k] = copy(names[k])
  return out as T
}

/** The habit with the values already saved for a later day (see shownOn): what an edit must start from. */
export function waitingOf<T extends object>(habit: T): T {
  return ((habit as { [WAITING]?: T })[WAITING] ?? habit) as T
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

/** The days between an archive and its restore ('YYYY-MM-DD', both included), oldest first. The day of the
 *  archive and the day of the restore still count. Read from the versions: none = no gap known. */
export function archiveGaps(habit: object): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = []
  let since: string | null = null
  for (const v of historyOf(habit) ?? []) {
    if (v.kind === 'archive') since ??= v.validFrom
    else if (v.kind === 'unarchive' && since !== null) {
      const gap = { from: addDays(since, 1), to: addDays(v.validFrom, -1) }
      if (gap.from <= gap.to) out.push(gap)
      since = null
    }
  }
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

const cleanNote = (n: string | undefined) => n?.trim().slice(0, MAX_VERSION_NOTE_LENGTH) || undefined

/**
 * The row a change writes to the habit's history. 'create', 'archive' and 'unarchive' always write one. An
 * edit writes one only when a field of the snapshot changed (habitChangeLines), or a note was given ('note');
 * null = nothing to write. Every save is its own row, also on the same day (owner, 2026-12-23: the history
 * is complete, a change undone later that day stays in it); the day is judged by its last row. Pure.
 */
export function planVersionWrite(w: VersionWrite): HabitVersion | null {
  const note = cleanNote(w.note)
  const after = rulesOf(w.after)
  const base = {
    id: w.newId(),
    habitId: w.habitId,
    validFrom: w.day,
    rules: after,
    ...(note ? { note } : {}),
    source: w.source,
    createdAt: w.now,
    updatedAt: w.now,
  }
  if (w.kind !== 'edit' && w.kind !== 'note') {
    const before = w.kind === 'create' ? undefined : rulesOf(w.before ?? after)
    return { ...base, kind: w.kind, ...(before ? { before } : {}), changes: [KIND_LINE[w.kind]!] }
  }
  const before = rulesOf(w.before ?? {})
  const lines = habitChangeLines(before, after)
  if (lines.length === 0 && !note) return null
  return { ...base, kind: lines.length > 0 ? 'edit' : 'note', before, changes: lines }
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

/** False for the row that only carries a hand edit into a change still waiting: today's row already tells it. */
const tells = (v: HabitVersion) => v.changes.length > 0 || v.note !== undefined

/** One period's changes for the exports: [{ day, lines, note? }], oldest first; [] when none. */
export function periodChanges(
  habit: object,
  from: string,
  to: string,
): { day: string; lines: string[]; note?: string; rebuilt?: true }[] {
  return versionsIn(habit, from, to)
    .filter(tells)
    .map((v) => ({
      day: v.validFrom,
      lines: versionLines(v),
      ...(v.note ? { note: v.note } : {}),
      ...(v.source === 'ricostruito' ? { rebuilt: true as const } : {}),
    }))
}

/** One entry of the habit page's "Storico". */
export interface HabitLogEntry {
  id: string
  day: string
  /** When it was saved; absent on rebuilt rows (only their day is known). */
  at?: number
  lines: string[]
  note?: string
  source?: HabitVersionSource
}

/** A row's lines with the long texts whole: the stored ones are clipped to fit their caps. */
function wholeLines(v: HabitVersion): string[] {
  const clippedRow =
    v.changes.length >= MAX_VERSION_CHANGES || v.changes.some((l) => l.includes('…') || l.length >= MAX_CHANGE_LENGTH)
  return v.kind === 'edit' && v.source !== 'ricostruito' && clippedRow
    ? changeLines(v.before, v.rules, plain)
    : v.changes
}

/**
 * Everything that happened to the habit itself (never its check-offs), newest first: each version, plus the
 * creation and the archiving read from the habit's own row when they came before the history existed
 * (14/12/2026). `partial` = the habit is older than its history, so earlier changes are unknown. Pure.
 */
export function habitLog(habit: Pick<Habit, 'id' | 'createdAt' | 'archivedAt'>): {
  entries: HabitLogEntry[]
  partial: boolean
} {
  const versions = historyOf(habit) ?? []
  const entries: HabitLogEntry[] = versions.filter(tells).map((v) => ({
    id: v.id,
    day: v.validFrom,
    ...(v.source === 'ricostruito' ? {} : { at: v.createdAt }),
    lines: wholeLines(v),
    ...(v.note ? { note: v.note } : {}),
    source: v.source,
  }))
  const own = (kind: HabitVersionKind, at: number): HabitLogEntry => ({
    id: `${habit.id}-${kind}`,
    day: dayKey(new Date(at)),
    at,
    lines: [KIND_LINE[kind]!],
  })
  const partial = !versions.some((v) => v.kind === 'create')
  if (partial) entries.unshift(own('create', habit.createdAt))
  if (habit.archivedAt !== undefined && !versions.some((v) => v.kind === 'archive'))
    entries.push(own('archive', habit.archivedAt))
  // Stable: entries of the same day keep the order above.
  entries.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  return { entries: entries.reverse(), partial }
}

/** Every habit's log together, by day, newest first (a day's rebuilt rows, with no time, last). Pure. */
export function habitsLog<T extends Pick<Habit, 'id' | 'createdAt' | 'archivedAt'>>(
  habits: readonly T[],
): { days: { day: string; rows: { habit: T; entry: HabitLogEntry }[] }[]; partial: boolean } {
  const logs = habits.map((habit) => ({ habit, ...habitLog(habit) }))
  const byDay = new Map<string, { habit: T; entry: HabitLogEntry }[]>()
  for (const { habit, entries } of logs)
    for (const entry of entries) {
      const rows = byDay.get(entry.day)
      if (rows) rows.push({ habit, entry })
      else byDay.set(entry.day, [{ habit, entry }])
    }
  const days = [...byDay].sort(([a], [b]) => (a < b ? 1 : -1))
  return {
    days: days.map(([day, rows]) => ({ day, rows: rows.sort((a, b) => (b.entry.at ?? 0) - (a.entry.at ?? 0)) })),
    partial: logs.some((l) => l.partial),
  }
}

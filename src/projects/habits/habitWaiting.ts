// Edits made by hand while a change is waiting for its day (a habits plan `validFrom`; owner 2027-01-02): the edit
// counts from today, the waiting change still starts on its own day and keeps the edit. Everything is added as new
// history rows, none is rewritten, so two devices editing offline merge as any other two saves (the last one wins).
// Pure: no React, no Dexie (lib/habitSync.ts does the writes).

import type { HabitRules, HabitVersion } from '../../lib/db'
import { habitLevelKind, minimoDays } from './habitLevels.ts'
import { RULE_KEYS, cleanRules, habitChangeLines, historyOf, rulesOf, shownOn, sortVersions } from './habitVersions.ts'

type RuleKey = (typeof RULE_KEYS)[number]
type Level = HabitRules['minimo']

/** What an unset field means: a save that only writes the default is not a change. */
const DEFAULTS: HabitRules = {
  direction: 'do',
  target: 7,
  perDay: 1,
  grace: 0,
  graceScope: 'week',
  kind: 'forever',
  measureMealMin: 1,
}

const same = (a: HabitRules, b: HabitRules, k: RuleKey) =>
  JSON.stringify(a[k] ?? DEFAULTS[k] ?? null) === JSON.stringify(b[k] ?? DEFAULTS[k] ?? null)

/** The fields that differ between two snapshots. */
function changedKeys(before: HabitRules, after: HabitRules): RuleKey[] {
  const b = cleanRules(before)
  const a = cleanRules(after)
  return RULE_KEYS.filter((k) => !same(a, b, k))
}

const SPECIAL: readonly RuleKey[] = ['minimo', 'pieno', 'direction', 'measure']
const MEASURE_KEYS: readonly RuleKey[] = ['measureLimits', 'measureMealMin', 'measureSport']
const usesPieno = (r: HabitRules) => ['qty', 'qty-week'].includes(habitLevelKind(r))

/** A Minimo edited against the waiting rules, as it fits today's (`out`: maybe another weekly target or taps a day);
 *  today's own when it cannot fit. */
function fitMinimo(out: HabitRules, edited: Level): Level {
  const own = out.minimo
  if (!edited) return edited
  const ownDays = minimoDays(out)
  const below = (n: number | null | undefined, max: number) => (n && max > 1 ? Math.min(n, max - 1) : undefined)
  const days = below(edited.scope === 'week' ? edited.value : (edited.weekDays ?? ownDays), out.target ?? 7)
  const { weekDays: _, ...bare } = edited
  const withDays = days ? { ...bare, weekDays: days } : bare
  switch (habitLevelKind(out)) {
    case 'week':
      return days && (edited.scope === 'week' || edited.weekDays) ? { value: days, unit: 'giorni', scope: 'week' } : own
    case 'taps':
    case 'taps-week': {
      const taps = edited.scope === 'taps' ? below(edited.value, out.perDay ?? 1) : undefined
      if (!taps) return own
      return { ...(habitLevelKind(out) === 'taps' ? bare : withDays), value: taps }
    }
    case 'qty':
      return edited.scope ? own : bare
    case 'qty-week':
      return edited.scope ? own : withDays
    default:
      return edited
  }
}

/** `base` (today's rules) with the fields `keys` of `after` (an edit that started from `before`), kept coherent:
 *  a field that only makes sense with a waiting change (the limits of a measure not on yet) waits with it. Pure. */
function mergeKeys(base: HabitRules, before: HabitRules, after: HabitRules, keys: readonly RuleKey[]): HabitRules {
  const out: HabitRules = { ...base }
  const has = (k: RuleKey) => keys.includes(k)
  const take = (k: RuleKey) => Object.assign(out, { [k]: after[k] })
  for (const k of keys) if (!SPECIAL.includes(k) && !MEASURE_KEYS.includes(k)) take(k)
  if (has('direction')) take('direction')
  if (has('measure')) for (const k of ['measure', 'direction', ...MEASURE_KEYS] as const) take(k)
  else if (out.measure === after.measure) for (const k of MEASURE_KEYS) if (has(k)) take(k)
  // As habitSync cleanDetails: app limits are a daily "don't" habit, the other measures a habit to do.
  if (out.measure === 'app-limits') Object.assign(out, { direction: 'avoid', target: 7, perDay: 1 })
  else if (out.measure) out.direction = 'do'

  const sameType = out.measure === after.measure && (out.direction ?? 'do') === (after.direction ?? 'do')
  if (sameType) {
    if (has('pieno') && (usesPieno(before) || usesPieno(after))) take('pieno')
    if (has('minimo')) out.minimo = fitMinimo(out, after.minimo)
    // One of the pair edited against the other's waiting value: take both rather than a Minimo over the Pieno.
    const [m, p] = [out.minimo, out.pieno]
    const broken = m && p && !m.scope && usesPieno(out) && (m.unit !== p.unit || m.value >= p.value)
    if (broken && (has('minimo') || has('pieno')) && usesPieno(after)) {
      take('pieno')
      out.minimo = fitMinimo(out, after.minimo)
    }
  }
  return rulesOf(out)
}

/** The days after `today` a change waits for, with each day's last row, oldest first. */
function waitingDays(sorted: readonly HabitVersion[], today: string): HabitVersion[] {
  const byDay = new Map<string, HabitVersion>()
  for (const v of sorted) if (v.validFrom > today) byDay.set(v.validFrom, v)
  return [...byDay.values()]
}

/** One history row to write: the rules before and after on `day`. */
export interface RulesStep {
  day: string
  before: HabitRules
  after: HabitRules
}

/**
 * The rows a hand edit (`before` → `after`, both the stored rules) needs while a change is waiting: today's rules
 * with the edit, then each waiting day with it too. Null = nothing is waiting, or nothing of the edit can count
 * before that day (it then joins the waiting change). `habit` carries its versions (withHistory). Pure.
 */
export function editSteps(
  habit: object,
  before: HabitRules,
  after: HabitRules,
  today: string,
): { now: RulesStep; later: RulesStep[] } | null {
  const waiting = waitingDays(historyOf(habit) ?? [], today)
  if (waiting.length === 0) return null
  const keys = changedKeys(before, after)
  const base = rulesOf(shownOn(habit, today))
  const now = { day: today, before: base, after: mergeKeys(base, before, after, keys) }
  if (keys.length > 0 && habitChangeLines(now.before, now.after).length === 0) return null
  const later = waiting.map((v, i) => ({
    day: v.validFrom,
    before: v.rules,
    after: i === waiting.length - 1 ? after : mergeKeys(v.rules, before, after, keys),
  }))
  return { now, later: later.filter((s) => changedKeys(s.before, s.after).length > 0) }
}

/** Hand edits saved for a later day (before 2027-01-02 every edit joined the waiting change). */
export interface WaitingEdits {
  /** The day they count from. */
  day: string
  /** What they would change today, as history lines; empty = they only make sense with the waiting change. */
  lines: string[]
  steps: RulesStep[]
}

/** The hand edits of a habit still waiting for their day, or null. Only rows saved by the form count: what a plan
 *  changed waits on purpose. Needs the versions attached. Pure. */
export function waitingEdits(habit: object, today: string): WaitingEdits | null {
  const sorted = sortVersions(historyOf(habit) ?? [])
  const waiting = sorted.filter((v) => v.validFrom > today)
  const byHand = new Map<RuleKey, string>()
  for (const v of waiting)
    for (const k of changedKeys(v.before ?? {}, v.rules)) {
      if (v.source === 'form') byHand.set(k, v.validFrom)
      else byHand.delete(k)
    }
  if (byHand.size === 0) return null
  const base = rulesOf(shownOn(habit, today))
  const after = waiting.at(-1)!.rules
  const before = waiting.find((v) => v.source === 'form')!.before ?? {}
  const keys = [...byHand.keys()].filter((k) => !same(cleanRules(base), cleanRules(after), k))
  if (keys.length === 0) return null
  const merged = mergeKeys(base, before, after, keys)
  const lines = habitChangeLines(base, merged)
  const day = keys.map((k) => byHand.get(k)!).sort()[0]!
  const later = waitingDays(sorted, today)
    .slice(0, -1)
    .map((v) => ({ day: v.validFrom, before: v.rules, after: mergeKeys(v.rules, before, after, keys) }))
    .filter((s) => changedKeys(s.before, s.after).length > 0)
  return { day, lines, steps: lines.length > 0 ? [{ day: today, before: base, after: merged }, ...later] : [] }
}

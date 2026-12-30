// Measured habits (M1): a "don't" habit checked against data the owner enters
// anyway, so a forgotten slip can't read as kept. One kind for now,
// 'app-limits': the habit is "don't press 'extend 15 min' on the iOS app
// limits"; the Sunday "App più usate" answer of the Life week (ref
// 'screen-apps', weekly minutes per app) proves the minimum number of
// extensions: an app used W minutes in the week with a daily limit L was
// extended at least ceil((W - 7L) / 15) times. The week counts
// max(manual slips, verified minimum); no apps answer = unverified (never a
// success). Pure: no React, no Dexie. Keyed on Habit.measure so other kinds
// (steps, weight) can be added next to it.
//
// 12/12/2026: measured days. When the week has measured screen time
// (life_screen_days, from ~/life, `.screen` on AppsByWeek), the evidence comes
// from it, per day: a day's extensions = ceil((minutes of the app that day -
// daily limit) / 15) when over, so a slip sits on its real day. Only the days
// measured count (a week measured from Wednesday allows 5 x the limit). Weeks
// with no measured day keep the Sunday answer rule.
//
// 14/12/2026: a partial day (today, still growing) is left out of the week's
// evidence: its extensions are "so far" (partialDayExtensions), and the
// automatic day marks (habitAppLimitsDays.ts) only cover complete days, so the
// sum of the day marks is the week's `verified`. From that day the habit is
// automatic only (habitAutomatic.ts): its ticks are those marks, so `manual`
// equals `verified` and the verdict rule (grace = extensions a week) is the
// same one, fed by data alone.

import type { Habit, HabitAppLimit, LifeEntry, LifeScreenDayData, LifeWeek } from '../../lib/db'
import { MAX_MEASURE_LIMITS } from '../../lib/habitCaps'
import { iphoneAppSeconds, parseApps, type AppUsage } from '../../lib/appUsage'
import { addDays } from '../../lib/dates'
/** Minutes one "extend" on an iOS app limit adds. */
export const EXTENSION_MINUTES = 15

/** Sunday apps answers by week (Monday key), only weeks with at least one row. */
export type AppsByWeek = ReadonlyMap<string, readonly AppUsage[]> & {
  /** Measured screen time by day ('YYYY-MM-DD'); absent = no measured day anywhere. */
  readonly screen?: ReadonlyMap<string, LifeScreenDayData> | undefined
}

/** The apps map with the measured days attached (see AppsByWeek). */
export function withScreen(
  apps: Map<string, AppUsage[]>,
  screen: ReadonlyMap<string, LifeScreenDayData> | undefined,
): AppsByWeek {
  return screen && screen.size ? Object.assign(apps, { screen }) : apps
}

/** True for a habit checked against the Sunday apps answer. */
export function isAppLimits(h: Pick<Habit, 'measure' | 'measureLimits'>): boolean {
  return h.measure === 'app-limits' && (h.measureLimits?.length ?? 0) > 0
}

/** Every Life week's apps answer (the Sunday entry `screen-apps`; the latest one wins). */
export function appsByWeek(weeks: readonly LifeWeek[], entries: readonly LifeEntry[]): Map<string, AppUsage[]> {
  const latest = new Map<string, { at: number; answer: unknown }>()
  for (const e of entries) {
    if (e.kind !== 'sunday' || e.ref !== 'screen-apps' || e.value.answer === null) continue
    const prev = latest.get(e.week)
    if (!prev || e.createdAt >= prev.at) latest.set(e.week, { at: e.createdAt, answer: e.value.answer })
  }
  const out = new Map<string, AppUsage[]>()
  for (const w of weeks) {
    const rows = parseApps(latest.get(w.week)?.answer)
    if (rows.length) out.set(w.week, rows)
  }
  return out
}

/** The apps every live app-limits habit limits, each once (case-insensitive), in habit order. */
export function limitedApps(habits: readonly Habit[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const h of habits) {
    if (h.archivedAt !== undefined || !isAppLimits(h)) continue
    for (const l of h.measureLimits ?? []) {
      const key = l.app.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      out.push(l.app)
    }
  }
  return out.slice(0, MAX_MEASURE_LIMITS)
}

/** The limits of every live app-limits habit, each app once (case-insensitive), in habit order. */
export function appLimitsOf(habits: readonly Habit[]): HabitAppLimit[] {
  const seen = new Set<string>()
  const out: HabitAppLimit[] = []
  for (const h of habits) {
    if (h.archivedAt !== undefined || !isAppLimits(h)) continue
    for (const l of h.measureLimits ?? []) {
      const key = l.app.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      out.push(l)
    }
  }
  return out
}

/** Minimum extensions behind `used` minutes over `days` days on an app limited to `daily` minutes a day. */
export function extensionsFor(used: number, daily: number, days = 7): number {
  return Math.max(0, Math.ceil((used - days * daily) / EXTENSION_MINUTES))
}

/** One limited app in one week. `weekly` null = not in that week's answer (no evidence). */
export interface AppWeek {
  app: string
  /** Daily limit, minutes. */
  limit: number
  weekly: number | null
  /** 7 x limit. */
  allowed: number
  extensions: number
}

/** What a week's apps answer proves for a habit's limits. */
export interface WeekEvidence {
  /** Minimum extensions over the apps found. */
  verified: number
  apps: AppWeek[]
  /** Limited apps missing from the answer: no evidence, not 0. */
  missing: string[]
  /** Measured weeks only: extensions per measured day (every day measured, 0 included). */
  days?: Record<string, number>
}

/** The evidence of a week from the measured days in it; null when none of its days is measured. */
export function measuredWeekEvidence(
  limits: readonly HabitAppLimit[],
  screen: ReadonlyMap<string, LifeScreenDayData> | undefined,
  monday: string,
  /** Days left out: a rest day wins over its data, and so does a day outside the habit (weeks from 4/1/2027). */
  isOut: (day: string) => boolean = () => false,
): WeekEvidence | null {
  if (!screen) return null
  const measured: [string, LifeScreenDayData][] = []
  for (let i = 0; i < 7; i++) {
    const day = addDays(monday, i)
    const data = screen.get(day)
    if (data && !data.partial && !isOut(day)) measured.push([day, data])
  }
  if (measured.length === 0) return null
  const days: Record<string, number> = Object.fromEntries(measured.map(([d]) => [d, 0]))
  const apps = limits.map((l): AppWeek => {
    let minutes = 0
    let extensions = 0
    for (const [day, data] of measured) {
      const m = iphoneAppSeconds(data, l.app) / 60
      minutes += m
      const e = extensionsFor(m, l.minutes, 1)
      extensions += e
      days[day] = (days[day] ?? 0) + e
    }
    return {
      app: l.app,
      limit: l.minutes,
      weekly: Math.round(minutes),
      allowed: measured.length * l.minutes,
      extensions,
    }
  })
  return { verified: apps.reduce((n, a) => n + a.extensions, 0), apps, missing: [], days }
}

/** Extensions on one measured day: the sum over the limited apps of ceil((minutes - limit) / 15). */
export function dayExtensions(limits: readonly HabitAppLimit[], data: LifeScreenDayData): number {
  let n = 0
  for (const l of limits) n += extensionsFor(iphoneAppSeconds(data, l.app) / 60, l.minutes, 1)
  return n
}

/** Today's extensions so far, when today is measured but still partial; null otherwise. */
export function partialDayExtensions(
  limits: readonly HabitAppLimit[],
  screen: ReadonlyMap<string, LifeScreenDayData> | undefined,
  today: string,
): number | null {
  const data = screen?.get(today)
  return data?.partial ? dayExtensions(limits, data) : null
}

/** The evidence of one week for an app-limits habit: the measured days first, else the Sunday answer. */
export function appsEvidence(
  limits: readonly HabitAppLimit[],
  apps: AppsByWeek | undefined,
  monday: string,
  isOut?: (day: string) => boolean,
) {
  return measuredWeekEvidence(limits, apps?.screen, monday, isOut) ?? weekEvidence(limits, apps?.get(monday))
}

/** The evidence of one week; null when the week has no apps answer (unverified). */
export function weekEvidence(
  limits: readonly HabitAppLimit[],
  rows: readonly AppUsage[] | undefined,
): WeekEvidence | null {
  if (!rows || rows.length === 0) return null
  const byName = new Map<string, number>()
  for (const r of rows) {
    const key = r.app.trim().toLowerCase()
    if (!byName.has(key)) byName.set(key, r.minutes)
  }
  const apps = limits.map((l): AppWeek => {
    const weekly = byName.get(l.app.trim().toLowerCase())
    const allowed = 7 * l.minutes
    return weekly === undefined
      ? { app: l.app, limit: l.minutes, weekly: null, allowed, extensions: 0 }
      : { app: l.app, limit: l.minutes, weekly, allowed, extensions: extensionsFor(weekly, l.minutes) }
  })
  return {
    verified: apps.reduce((n, a) => n + a.extensions, 0),
    apps,
    missing: apps.filter((a) => a.weekly === null).map((a) => a.app),
  }
}

/** The slips a week counts: the higher of what was ticked and what the data proves. */
export function weekSlips(manual: number, verified: number): number {
  return Math.max(manual, verified)
}

/** Slips a week tolerates: the weekly grace, or 7 x the daily one. */
export function weeklyAllowance(h: Pick<Habit, 'grace' | 'graceScope'>): number {
  const g = h.grace ?? 0
  return h.graceScope === 'day' ? 7 * g : g
}

/**
 * The verdict of a measured week. `manualHit` is the week judged on the ticks
 * alone (the normal avoid/grace rule). When the data proves no more slips than
 * were ticked, that verdict stands; when it proves more, the week also needs
 * the proven count within the week's allowance. Unverified (no evidence) or
 * nothing expected yet = null.
 */
export function measuredHit(
  manualHit: boolean | null,
  manual: number,
  evidence: WeekEvidence | null,
  allowance: number,
): boolean | null {
  if (manualHit === null || evidence === null) return null
  if (!manualHit) return false
  return evidence.verified <= manual || evidence.verified <= allowance
}

/**
 * A measured week held only at its Minimo (HB1c): hit, but not clean. some slips counted
 * (ticked or proven) within the allowance.
 */
export function measuredAtMinimo(hit: boolean | null, slips: number | null, evidence: WeekEvidence | null): boolean {
  if (hit !== true || evidence === null) return false
  return (slips ?? 0) > 0
}

/** "2h 05m"-free short minutes: "45 min" / "1h 10". */
export function shortMinutes(m: number): string {
  const h = Math.floor(m / 60)
  const r = Math.round(m % 60)
  return h ? `${h}h${r ? ` ${String(r).padStart(2, '0')}` : ''}` : `${r} min`
}

/** One line for the recap: "verificate ≥3 estensioni (YouTube +45 min)". */
export function evidenceLine(e: WeekEvidence): string {
  const over = e.apps.filter((a) => a.extensions > 0)
  if (e.verified === 0) return 'verificato: nessuna estensione'
  return `verificate ≥${e.verified} estension${e.verified === 1 ? 'e' : 'i'} (${over
    .map((a) => `${a.app} +${shortMinutes((a.weekly ?? 0) - a.allowed)}`)
    .join(', ')})`
}

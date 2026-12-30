import type { LifeAnswer, LifeEntry, LifeScreenDay, LifeScreenDayData, LifeWeek } from '../../../lib/db'
import { addDays } from '../../../lib/dates.ts'
import { serializeApps } from '../../../lib/appUsage.ts'
import { measuredSundayAnswers, screenDaysIn } from '../model/screenDays.ts'
import { parseApps, SCREEN_QUESTIONS, summarizeWeek, type AppUsage } from '../model'

/** From this many whole measured days on, the measured week replaces the typed answers. */
export const ENOUGH_DAYS = 5

export interface WeekScreen {
  source: 'measured' | 'typed' | 'none'
  /** By question id (SCREEN_QUESTIONS), whatever the source. */
  answers: ReadonlyMap<string, LifeAnswer>
  /** Whole days measured in the week. */
  days: number
}

/**
 * The one place that says which screen time a week has (RV10): the measured days when they are enough, or when
 * nothing was typed; else the typed answers. The measured values are read, never copied into the answers, so
 * a week looked at on Saturday is right on Monday.
 */
export function weekScreen(
  typed: ReadonlyMap<string, LifeAnswer>,
  days: ReadonlyMap<string, LifeScreenDayData>,
  limited: readonly string[],
): WeekScreen {
  const m = measuredSundayAnswers(days, limited)
  const hasTyped = [...typed.values()].some((v) => v !== null)
  if (!m || (m.days < ENOUGH_DAYS && hasTyped))
    return { source: hasTyped ? 'typed' : 'none', answers: typed, days: m?.days ?? 0 }
  const answers = new Map<string, LifeAnswer>([
    ['screen-total', m.total],
    ['screen-avg', m.avg],
    ...Object.entries(m.categories),
    ['screen-apps', serializeApps(m.apps)],
  ])
  return { source: 'measured', answers, days: m.days }
}

export interface DurationSeries {
  /** The fixed question id (stable: picks the series colour). */
  id: string
  /** The fixed question label. */
  label: string
  /** Minutes per week, aligned with `weeks`; null when not answered. */
  values: (number | null)[]
}

export interface ScreenTimeData {
  /** Week keys oldest to newest. */
  weeks: string[]
  /** The last of `weeks` is the one in progress: its total is not a whole week's. */
  inProgress: boolean
  series: DurationSeries[]
  /** Newest week with an apps answer, with the previous such week for deltas. */
  apps: { week: string; rows: AppUsage[]; previous: Map<string, number> } | null
}

/**
 * The weeks' screen time (weekScreen: measured where it is, typed elsewhere) as one series per question, and
 * the latest top apps.
 * Only weeks <= currentWeek, newest `max`.
 */
export function buildScreenTime(
  weeks: readonly LifeWeek[],
  entries: readonly LifeEntry[],
  currentWeek: string,
  max: number,
  screenRows: readonly LifeScreenDay[] = [],
  limited: readonly string[] = [],
): ScreenTimeData {
  const shown = weeks
    .filter((w) => w.week <= currentWeek)
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-max)
  const durations = SCREEN_QUESTIONS.filter((q) => q.type === 'duration')
  const byWeek = new Map<string, ReadonlyMap<string, LifeAnswer>>()
  const appWeeks: { week: string; rows: AppUsage[] }[] = []
  for (const w of shown) {
    const days = screenDaysIn(screenRows, w.week, addDays(w.week, 6))
    const screen = weekScreen(summarizeWeek(w.plan, entries).screen, days, limited).answers
    byWeek.set(w.week, screen)
    const rows = parseApps(screen.get('screen-apps'))
    if (rows.length) appWeeks.push({ week: w.week, rows })
  }
  const used = shown
    .filter((w) => durations.some((q) => typeof byWeek.get(w.week)?.get(q.id) === 'number'))
    .map((w) => w.week)
  const series = durations
    .map((q) => ({
      id: q.id,
      label: q.label,
      values: used.map((wk) => {
        const v = byWeek.get(wk)?.get(q.id)
        return typeof v === 'number' ? v : null
      }),
    }))
    .filter((s) => s.values.some((v) => v))
  const last = appWeeks[appWeeks.length - 1]
  const prev = appWeeks[appWeeks.length - 2]
  return {
    weeks: used,
    inProgress: used.at(-1) === currentWeek,
    series,
    apps: last
      ? {
          week: last.week,
          rows: [...last.rows].sort((a, b) => b.minutes - a.minutes),
          previous: new Map((prev?.rows ?? []).map((r) => [r.app.toLowerCase(), r.minutes])),
        }
      : null,
  }
}

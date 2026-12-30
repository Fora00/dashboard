import { shiftMonth } from '../../../lib/dates.ts'
import { isoWeekLabel, monthHabitLine, weekHabitTotal, type LifeHabit } from './habits.ts'

// --- Month check (read-only) ---------------------------------------------------
// What a month said about each habit, from data the app already holds: the
// live Habits page (the weekly trackers are retired, 2026-12-01). Pure; the
// Month view only renders it.

/** 'YYYY-MM' of a day key. */
export function monthOf(day: string): string {
  return day.slice(0, 7)
}

/** First and last day key of a 'YYYY-MM'. */
export function monthRange(month: string): { first: string; last: string } {
  const y = Number(month.slice(0, 4))
  const m = Number(month.slice(5, 7))
  const days = new Date(y, m, 0).getDate()
  return { first: `${month}-01`, last: `${month}-${String(days).padStart(2, '0')}` }
}

/** 'YYYY-MM' shifted by n months. */
export const addMonths = shiftMonth

export interface MonthWeekBar {
  /** Monday of the week. */
  week: string
  done: number
  /** Days of the week in the month, up to today, with a verdict ('d' or 'm'). */
  of: number
}

export interface MonthReport {
  month: string
  /** Last day the numbers cover: the month's end, or today in the current month. */
  upTo: string
  partial: boolean
}

/** One live Habits-page habit over the month (from the habit recap), for the export. */
export type MonthHabit = LifeHabit

/** One week of the month (its Monday in the month): the habits' totals. */
export interface MonthHabitWeek {
  /** Monday of the week. */
  week: string
  /** The week is not over yet (today falls in it). */
  partial: boolean
  habits: LifeHabit[]
}

export function buildMonthReport(month: string, today: string): MonthReport {
  const { last } = monthRange(month)
  const upTo = today < last ? today : last
  return { month, upTo, partial: upTo < last }
}

const pct = (n: number | null) => (n === null ? 'n/a' : `${n}%`)

/**
 * The month as Markdown for the `/month` analysis (read back with pbpaste, like
 * the week export): the progress lines against the previous month and the
 * live habits with their weeks. Numbers only.
 */
export function buildMonthMarkdown(
  report: MonthReport,
  lines: readonly { label: string; now: number | null; before: number | null }[],
  habits: readonly MonthHabit[] = [],
  weeks: readonly MonthHabitWeek[] = [],
): string {
  const out = [
    `# Life month ${report.month}`,
    '',
    `Covers ${report.month}-01 to ${report.upTo}${report.partial ? ' (month not over)' : ''}.${report.month >= '2027-01' ? ' Habits: the sum of the weeks starting in the month (by Monday).' : ''}`,
    '',
    '## Progress lines (mean over the weeks, vs the previous month)',
    ...lines.map((l) => `- ${l.label}: ${pct(l.now)} (before: ${pct(l.before)})`),
    '',
    '## Habits (live, from the Habits page)',
  ]
  for (const h of habits) out.push(monthHabitLine(h))
  if (habits.length === 0) out.push('- none')
  if (weeks.length) {
    // One line per week starting in the month, totals only, to check against the month plan's "Weeks".
    out.push('', '## Weeks (Habits-page totals per week starting in the month)')
    for (const w of weeks)
      out.push(
        `- ${isoWeekLabel(w.week)}${w.partial ? ' (week not over)' : ''}: ${w.habits.map((h) => weekHabitTotal(h, w.partial)).join(' · ') || 'no habits'}`,
      )
  }
  return out.join('\n') + '\n'
}

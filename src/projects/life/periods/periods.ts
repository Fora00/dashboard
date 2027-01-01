// "Mese, trimestre, anno" (owner, 2027-01-01): numbers only, never the plans' texts. A period is the weeks whose
// Monday falls in it, like the month on the Timeline and, from 2027, on the Habits page. Pure.
import { addDays } from '../../../lib/dates'
import type { ChartPoint } from '../week/chartPoints'
import type { HabitWeekRow } from '../week/liveHabitRatios'
import { monthOf } from '../model'
import { dayLabelIt, monthLabelIt } from '../timeline/timeline'

export type PeriodKind = 'mese' | 'trimestre' | 'anno'

const LENGTH: Record<PeriodKind, number> = { mese: 1, trimestre: 3, anno: 12 }

export interface Period {
  kind: PeriodKind
  /** Its months, 'YYYY-MM', oldest first. */
  months: string[]
  label: string
}

const shift = (month: string, n: number) => {
  const i = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`
}

/** The period of that kind holding `month`, moved by `by` periods. */
export function periodOf(kind: PeriodKind, month: string, by = 0): Period {
  const n = LENGTH[kind]
  const back = (Number(month.slice(5, 7)) - 1) % n
  const first = shift(month, by * n - back)
  const year = first.slice(0, 4)
  const label =
    kind === 'mese'
      ? monthLabelIt(first)
      : kind === 'anno'
        ? year
        : `${Math.ceil(Number(first.slice(5, 7)) / 3)}º trimestre ${year}`
  return { kind, months: Array.from({ length: n }, (_, i) => shift(first, i)), label }
}

export const inPeriod = (p: Period, week: string) => p.months.includes(monthOf(week))

export interface Means {
  focus: number | null
  habits: number | null
  oggi: number | null
  /** Sunday mood, 1-5, one decimal. */
  mood: number | null
}

/** Mean of each line over the weeks that have it: a week without data is left out, never a zero. */
export function means(points: readonly ChartPoint[], moods: ReadonlyMap<string, number>, weeks: Set<string>): Means {
  const mean = (values: (number | null | undefined)[], scale = 1) => {
    const v = values.filter((x): x is number => typeof x === 'number')
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * scale) / scale : null
  }
  const mine = points.filter((p) => weeks.has(p.week))
  return {
    focus: mean(mine.map((p) => p.focus)),
    habits: mean(mine.map((p) => p.habits)),
    oggi: mean(mine.map((p) => p.oggi)),
    mood: mean(
      [...weeks].map((w) => moods.get(w)),
      10,
    ),
  }
}

export interface PeriodRow {
  /** The week's Monday (a month's rows) or 'YYYY-MM'. */
  key: string
  label: string
  weeks: Set<string>
}

/** The rows of the table: a month by week, a longer period by month. Nothing after the current week. */
export function periodRows(p: Period, currentWeek: string): PeriodRow[] {
  const mondays: string[] = []
  const first = `${p.months[0]}-01`
  const dow = (new Date(`${first}T12:00:00`).getDay() + 6) % 7
  for (let w = addDays(first, (7 - dow) % 7); inPeriod(p, w) && w <= currentWeek; w = addDays(w, 7)) mondays.push(w)
  if (p.kind === 'mese') return mondays.map((w) => ({ key: w, label: dayLabelIt(w), weeks: new Set([w]) }))
  return p.months.flatMap((m) => {
    const weeks = mondays.filter((w) => monthOf(w) === m)
    return weeks.length ? [{ key: m, label: monthLabelIt(m).slice(0, 3).toLowerCase(), weeks: new Set(weeks) }] : []
  })
}

export interface HabitTally {
  id: string
  emoji: string
  name: string
  /** Weeks held (the Minimo counts) over the weeks with a verdict. */
  held: number
  judged: number
}

/** Each habit over the period's finished weeks. A week without data or verdict is left out. Best share first. */
export function habitTallies(
  byWeek: ReadonlyMap<string, readonly HabitWeekRow[]>,
  weeks: Set<string>,
  currentWeek: string,
): HabitTally[] {
  const out = new Map<string, HabitTally>()
  for (const week of [...weeks].sort()) {
    if (week >= currentWeek) continue
    for (const r of byWeek.get(week) ?? []) {
      if (r.hit === null || r.verified === false) continue
      const t = out.get(r.id) ?? { id: r.id, emoji: r.emoji, name: r.name, held: 0, judged: 0 }
      t.judged++
      if (r.hit) t.held++
      out.set(r.id, t)
    }
  }
  return [...out.values()].sort(
    (a, b) => b.held / b.judged - a.held / a.judged || b.judged - a.judged || a.name.localeCompare(b.name, 'it'),
  )
}

// The verdict chosen for a month on the Mese page (RV9). It is the habit's own verdict; the month it was given for
// is the note of its history row, so next month starts without a choice and this one still shows it. Pure.
import type { Habit, HabitVerdict } from '../../../lib/db'
import { historyOf } from '../../habits/habitVersions'

export const monthVerdictNote = (month: string) => `Verdetto del mese ${month}`

/** What was chosen for `month`: the last history row with its note; undefined when nothing was, or it was undone. */
export function monthVerdict(habit: Habit, month: string): HabitVerdict | undefined {
  const rows = (historyOf(habit) ?? []).filter((v) => v.note === monthVerdictNote(month))
  return rows.reduce<(typeof rows)[number] | undefined>((a, b) => (a && a.updatedAt > b.updatedAt ? a : b), undefined)
    ?.rules.verdict
}

/** The end day of an experiment still running: a verdict now would hide that it ends. Null = it can be judged. */
export function verdictWaits(habit: Pick<Habit, 'kind' | 'cycleEnd'>, today: string): string | null {
  return habit.kind !== 'forever' && habit.cycleEnd !== undefined && habit.cycleEnd > today ? habit.cycleEnd : null
}

import type { Habit } from '../../lib/db'
import { addDays, weekStart } from '../../lib/dates'

// Pure rules behind the habit detail's "Zona pericolosa" (HabitDanger.tsx) and the closed-habit hint.

/** The typed name matches the habit's: trimmed, case and accents of the
 *  keyboard aside (iOS capitalises the first letter on its own). */
export function nameMatches(typed: string, name: string): boolean {
  const norm = (s: string) => s.trim().normalize('NFC').toLocaleLowerCase('it')
  return norm(typed) !== '' && norm(typed) === norm(name)
}

/** The Sunday a closed habit gets archived on: the /settimana of the week
 *  its cycle ends. Null when the habit is not closed, is already archived,
 *  or has no cycle end. */
export function closedArchiveSunday(habit: Habit): string | null {
  if (habit.verdict !== 'closed' || habit.archivedAt !== undefined || !habit.cycleEnd) return null
  return addDays(weekStart(habit.cycleEnd), 6)
}

/** 'YYYY-MM-DD' → 'DD/MM'. */
export function shortDate(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}`
}

/** The line under "Chiusa: archiviala a fine settimana": when, or that it is overdue. */
export function closedArchiveWhen(sunday: string, today: string): string {
  if (today < sunday) return `Alla chiusura della settimana, domenica ${shortDate(sunday)}.`
  if (today === sunday) return 'Oggi, alla chiusura della settimana.'
  return `Era da archiviare domenica ${shortDate(sunday)}.`
}

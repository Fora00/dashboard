// How the today tiles are ordered (Habits page and Life → Oggi), chosen on the
// Habits page and remembered per device (owner, 2026-12-07). Default: alphabetical.

import { usePersistedState } from '../../lib/safeStorage'

export type HabitSort = 'alpha' | 'urgency'

export const HABIT_SORTS: readonly { key: HabitSort; label: string; hint: string }[] = [
  { key: 'alpha', label: 'A–Z', hint: 'Alfabetico' },
  { key: 'urgency', label: 'Urgenza', hint: 'A rischio, poi aperte, poi fatte oggi' },
]

export const HABIT_SORT_KEY = 'habits.sort'

export const sanitizeHabitSort = (raw: unknown): HabitSort => (raw === 'urgency' ? 'urgency' : 'alpha')

export function useHabitSort(): [HabitSort, (next: HabitSort) => void] {
  return usePersistedState<HabitSort>(HABIT_SORT_KEY, 'alpha', sanitizeHabitSort)
}

import { usePersistedState } from '../../lib/safeStorage'

export const HABIT_VIEWS = ['today', 'week', 'month', 'board', 'expiring', 'categories'] as const
export type HabitView = (typeof HABIT_VIEWS)[number]

export const VIEW_LABEL: Record<HabitView, string> = {
  today: 'Oggi',
  week: 'Settimana',
  month: 'Mese',
  board: 'Board',
  expiring: 'Scadenze',
  categories: 'Categorie',
}

/** The Habits page's tabs; the other views open from its ⋯ menu. */
export const PAGE_TABS: readonly HabitView[] = ['today', 'week', 'month']

const isView = (v: unknown): v is HabitView => HABIT_VIEWS.includes(v as HabitView)

/** The view shown, remembered per place ('habits:view', 'life:habits-view'). */
export function useHabitView(key: string): [HabitView, (next: HabitView) => void] {
  const [view, setView] = usePersistedState<HabitView>(key, 'today', (raw) => (isView(raw) ? raw : 'today'))
  return [view, setView]
}

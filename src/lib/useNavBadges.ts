import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { habitProgress } from './homeToday'
import { useToday } from './useToday'
import { readHabitsWithChecks } from '../projects/habits/readHabitChecks'

/** Small live counts beside a project in the nav (habits left today, unread links); no entry at zero. */
export function useNavBadges(visibleIds: ReadonlySet<string>): ReadonlyMap<string, number> {
  const today = useToday()
  const showHabits = visibleIds.has('habits')
  const habits = useLiveQuery(async () => {
    if (!showHabits) return 0
    const { habits: list, checks } = await readHabitsWithChecks(today)
    return habitProgress(list, checks, today).remaining
  }, [today, showHabits])
  const links = useLiveQuery(() => db.links.where('read').equals(0).count())
  const out = new Map<string, number>()
  if (habits) out.set('habits', habits)
  if (links) out.set('links', links)
  return out
}

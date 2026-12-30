import type { ReactNode } from 'react'
import type { Habit } from '../../lib/db'
import { Snackbar } from '../../components/Snackbar'
import { dayRows, restoreDay } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'

/** Runs a write on a habit's day and, when it left the day empty, offers "Annulla", which puts back the day
 *  as it was (taps, amount and reason included). Render `undoBar` once in the view. */
export function useClearUndo(): {
  withUndo: <T>(habit: Pick<Habit, 'id' | 'name'>, day: string, write: () => Promise<T>) => Promise<T>
  undoBar: ReactNode
} {
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  return {
    withUndo: async (habit, day, write) => {
      const before = await dayRows(habit.id, day)
      const out = await write()
      if (before.length > 0 && (await dayRows(habit.id, day)).length === 0)
        trigger(`${habit.name}: giornata azzerata`, () =>
          runSafe(restoreDay, 'Ripristino non riuscito')(habit.id, day, before),
        )
      return out
    },
    undoBar: pending && <Snackbar label={pending.label} onUndo={confirmUndo} />,
  }
}

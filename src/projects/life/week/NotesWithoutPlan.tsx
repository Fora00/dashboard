import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { Snackbar } from '../../../components/Snackbar'
import { NotesForLater } from './NotesForLater'

/** "Note per dopo" on a week that has no plan yet: a note needs only the week it was written in. */
export function NotesWithoutPlan({ week }: { week: string }) {
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  return (
    <section className="mb-6" aria-label="Note per dopo">
      <h2 className="mb-2 text-sm font-medium text-slate-600 dark:text-slate-300">📝 Note per dopo</h2>
      <NotesForLater week={week} target="settimana" trigger={trigger} />
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </section>
  )
}

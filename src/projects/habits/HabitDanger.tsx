import { useId, useState } from 'react'
import type { Habit } from '../../lib/db'
import { Button } from '../../components/Button'
import { INPUT } from '../../components/field'
import { deleteHabit, setArchived } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { nameMatches } from './habitDeleteRules'

/** "Zona pericolosa" at the bottom of the habit detail: archive / restore
 *  (one tap, reversible) and delete (the habit and its whole history, for
 *  good). Delete only arms once the habit's name is typed, so it can't fire
 *  by accident. Both write to Dexie and sync like any other habit edit; once
 *  deleted the id no longer resolves and the page goes back by itself
 *  (HabitPage). */
export function HabitDanger({ habit }: { habit: Habit }) {
  const archived = habit.archivedAt !== undefined
  const [deleting, setDeleting] = useState(false)
  const [typed, setTyped] = useState('')
  const ids = { title: useId(), warn: useId(), input: useId() }
  const armed = nameMatches(typed, habit.name)

  function cancel() {
    setDeleting(false)
    setTyped('')
  }

  return (
    <section
      aria-labelledby={ids.title}
      data-testid="habit-danger"
      className="space-y-4 rounded-xl border border-rose-300 p-4 dark:border-rose-900"
    >
      <h3 id={ids.title} className="text-sm font-semibold text-rose-700 dark:text-rose-400">
        Zona pericolosa
      </h3>

      <div className="space-y-1.5">
        <Button
          variant="ghost"
          onClick={() =>
            void runSafe(setArchived, archived ? 'Ripristino non riuscito' : 'Archiviazione non riuscita')(
              habit,
              !archived,
            )
          }
        >
          {archived ? '↩ Ripristina' : '🗄 Archivia'}
        </Button>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {archived
            ? 'Archiviata: la storia resta sulla Board. Ripristina per rimetterla tra le abitudini di oggi.'
            : 'La toglie da oggi, la storia resta sulla Board. Si può ripristinare quando vuoi.'}
        </p>
      </div>

      <div className="space-y-2 border-t border-rose-200 pt-4 dark:border-rose-900/60">
        {!deleting ? (
          <>
            <Button variant="danger" onClick={() => setDeleting(true)}>
              Elimina…
            </Button>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Cancella l’abitudine e tutta la sua storia, per sempre.
            </p>
          </>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (armed) void runSafe(deleteHabit, 'Eliminazione non riuscita')(habit)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') cancel()
            }}
          >
            <p id={ids.warn} className="text-sm text-rose-700 dark:text-rose-300">
              Eliminare “{habit.name}”? Tutta la sua storia (spunte, note, riposi) viene cancellata per sempre, su tutti
              i dispositivi. Non si può annullare.
            </p>
            <label htmlFor={ids.input} className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Scrivi “{habit.name}” per confermare
            </label>
            <input
              id={ids.input}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              aria-describedby={ids.warn}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- the user just asked to delete: the field is the next step
              autoFocus
              className={INPUT}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="danger"
                disabled={!armed}
                className="bg-rose-600! text-white! hover:bg-rose-700! disabled:bg-rose-600/40! dark:text-white!"
              >
                Elimina per sempre
              </Button>
              <Button type="button" variant="ghost" onClick={cancel}>
                Annulla
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

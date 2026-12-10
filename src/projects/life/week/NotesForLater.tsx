import { useState } from 'react'
import type { LifeNoteEntry, LifeNoteTarget } from '../../../lib/db'
import { addNote, removeNote, restoreEntry, updateNote } from '../../../lib/lifeSync'
import { runSafe } from '../../../lib/runSafe'
import { LIFE_CAPS } from '../model'
import { useNotes } from './useNotes'

// OF7 "Note per dopo": jot something for Sunday (/settimana) or for the month (/month), offline
// too. The open ones go into the week / month export; the commands read them and tick nothing:
// tick them here once dealt with. Tap a note to tick it; ⋯ moves it to the other target or deletes it.

const TARGET_LABEL: Record<LifeNoteTarget, string> = { settimana: 'Per domenica', mese: 'Per il mese' }

function Row({
  note,
  trigger,
}: {
  note: LifeNoteEntry
  trigger: (label: string, undo: () => void | Promise<void>) => void
}) {
  const [menu, setMenu] = useState(false)
  const done = note.value.done
  const save = runSafe(updateNote, 'Salvataggio non riuscito')
  return (
    <li className="py-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          onClick={() => void save(note, { done: !done })}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-1 text-left text-sm"
        >
          <span
            aria-hidden
            className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs ${
              done ? 'border-emerald-400/60 bg-emerald-400/20' : 'border-slate-300 dark:border-slate-600'
            }`}
          >
            {done ? '✓' : ''}
          </span>
          <span className={done ? 'text-slate-500 line-through dark:text-slate-400' : ''}>{note.value.text}</span>
        </button>
        <button
          type="button"
          aria-label={`Opzioni per ${note.value.text}`}
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          ⋯
        </button>
      </div>
      {menu && (
        <div className="mt-1 flex flex-wrap gap-2 rounded-lg bg-slate-50 p-2 text-sm dark:bg-slate-900/60">
          <button
            type="button"
            onClick={() => void save(note, { target: note.value.target === 'settimana' ? 'mese' : 'settimana' })}
            className="min-h-10 rounded-lg border border-slate-200 px-3 dark:border-slate-700"
          >
            Sposta in {note.value.target === 'settimana' ? '"Per il mese"' : '"Per domenica"'}
          </button>
          <button
            type="button"
            onClick={() =>
              void runSafe(async () => {
                await removeNote(note.id)
                trigger('Nota eliminata', () => restoreEntry(note))
              }, 'Eliminazione non riuscita')()
            }
            className="min-h-10 rounded-lg border border-slate-200 px-3 text-rose-600 dark:border-slate-700"
          >
            Elimina
          </button>
        </div>
      )}
    </li>
  )
}

/** The notes of one target (the week page shows 'settimana', the Mese page 'mese'), with an add box. */
export function NotesForLater({
  week,
  target,
  trigger,
}: {
  week: string
  target: LifeNoteTarget
  trigger: (label: string, undo: () => void | Promise<void>) => void
}) {
  const notes = useNotes()
  const [draft, setDraft] = useState('')
  const mine = (notes ?? []).filter((n) => n.value.target === target).sort((a, b) => a.createdAt - b.createdAt)
  const open = mine.filter((n) => !n.value.done)
  const done = mine.filter((n) => n.value.done).slice(-5)
  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(ev) => {
          ev.preventDefault()
          void runSafe(async () => {
            if (await addNote(week, draft, target)) setDraft('')
          }, 'Salvataggio non riuscito')()
        }}
      >
        <input
          type="text"
          value={draft}
          maxLength={LIFE_CAPS.noteText}
          onChange={(ev) => setDraft(ev.target.value)}
          placeholder={target === 'settimana' ? 'Da dire domenica a /settimana…' : 'Da guardare nella review del mese…'}
          aria-label={`Nuova nota ${TARGET_LABEL[target].toLowerCase()}`}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700"
        >
          Aggiungi
        </button>
      </form>
      {notes && open.length === 0 && (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Nessuna nota aperta.</p>
      )}
      <ul className="mt-1 divide-y divide-slate-200 dark:divide-slate-800">
        {[...open, ...done].map((n) => (
          <Row key={n.id} note={n} trigger={trigger} />
        ))}
      </ul>
    </div>
  )
}

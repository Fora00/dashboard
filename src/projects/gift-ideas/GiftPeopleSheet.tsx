import { useState } from 'react'
import type { GiftIdea } from '../../lib/db'
import { confirm } from '../../lib/confirm'
import { deleteGiftPerson, MAX_NAME_LENGTH, renameGiftPerson, restoreGiftPerson } from '../../lib/giftIdeasSync'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import type { PeopleManagerContext } from '../../components/ListPage/ListPage'

/** Rename (blur/Enter saves) and delete the people gifts are for (pattern: trips/PeopleSheet). */
export function GiftPeopleSheet({ open, onClose, people, rows, trigger, forget }: PeopleManagerContext<GiftIdea>) {
  const [error, setError] = useState<{ id: string; text: string } | null>(null)

  async function saveName(id: string, current: string, input: HTMLInputElement) {
    if (input.value.trim() === current) {
      input.value = current
      setError(null)
      return
    }
    const result = await renameGiftPerson(id, input.value)
    if (!result.ok) {
      setError({
        id,
        text: result.reason === 'duplicate' ? 'Esiste già una persona con questo nome' : 'Scrivi un nome',
      })
      input.value = current
      return
    }
    setError(null)
  }

  async function remove(id: string, name: string, count: number) {
    const ok = await confirm({
      title: `Eliminare ${name}?`,
      body:
        count > 0
          ? `Verrà tolta da ${count} ${count === 1 ? 'idea' : 'idee'}. Le idee restano.`
          : 'Non è collegata a nessuna idea.',
      confirmLabel: 'Elimina',
      danger: true,
    })
    if (!ok) return
    const snapshot = await deleteGiftPerson(id)
    if (!snapshot) return
    forget(id)
    onClose()
    const n = snapshot.ideas.length
    trigger(`Eliminata ${name}${n > 0 ? ` da ${n} ${n === 1 ? 'idea' : 'idee'}` : ''} · Annulla`, () =>
      restoreGiftPerson(snapshot),
    )
  }

  return (
    <Sheet
      open={open}
      onClose={() => {
        setError(null)
        onClose()
      }}
      title="Persone"
    >
      {people.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Nessuna persona. Apri un’idea e tocca “+ Persona” per aggiungerne una.
        </p>
      ) : (
        <ul className="space-y-2">
          {people.map((p) => {
            const count = rows.filter((i) => (i.personIds ?? []).includes(p.id)).length
            return (
              <li key={p.id}>
                <div className="flex items-center gap-2">
                  <input
                    key={`name-${p.id}-${p.name}`}
                    defaultValue={p.name}
                    onBlur={(e) => void saveName(p.id, p.name, e.target)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    maxLength={MAX_NAME_LENGTH}
                    autoComplete="off"
                    enterKeyHint="done"
                    aria-label={`Nome di ${p.name}`}
                    className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-sm focus:border-(color:--accent-ring) focus:outline-none focus-visible:ring-2 focus-visible:ring-(color:--accent-ring) dark:border-slate-700 dark:bg-slate-800"
                  />
                  <Button
                    variant="danger"
                    onClick={() => void remove(p.id, p.name, count)}
                    aria-label={`Elimina ${p.name}`}
                    className="min-w-10"
                  >
                    ✕
                  </Button>
                </div>
                <p className="px-1 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {count} {count === 1 ? 'idea' : 'idee'}
                </p>
                {error?.id === p.id && <p className="px-1 text-xs text-rose-700 dark:text-rose-400">{error.text}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </Sheet>
  )
}

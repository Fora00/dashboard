import { useState } from 'react'
import { Button, buttonClass } from '../../../components/Button'
import { Fold, FOLD_CARD } from '../../../components/Fold'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import { Snackbar } from '../../../components/Snackbar'
import { MUTED } from '../../../components/text'
import { confirm } from '../../../lib/confirm'
import { dayKey, formatDate } from '../../../lib/dates'
import type { WorkoutEntry, WorkoutPlan, WorkoutSession } from '../../../lib/db'
import { deleteSession, replaceAll, restoreSession } from '../../../lib/eserciziSync'
import { writeJSON } from '../../../lib/safeStorage'
import { saveTextFile } from '../../../lib/share'
import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { exerciseById } from '../exercises'
import { GEAR_KEY, useGear } from '../gear'
import { useVotes, VOTES_KEY } from '../votes'
import { backupText, parseBackup } from './backup'
import { amountsText } from './dose'
import { loadText, type Load } from './load'
import { effortLabel, NOTICE } from './parts'
import { growth } from './progress'
import { usePlan, useSessions } from './useWorkout'

const date = (at: number) => formatDate(at, { day: 'numeric', month: 'short', year: 'numeric' }, 'it-IT')

/** "3 × 10 per lato · 12 kg" */
function entryText(e: WorkoutEntry): string {
  const loads = [...new Set(e.sets.map((s) => s.load))].filter((l): l is Exclude<Load, ''> => l !== '')
  const amounts = amountsText(
    e.sets.map((s) => s.amount),
    e.unit,
    e.per,
  )
  return [amounts, ...(loads.length > 0 ? [loads.map(loadText).join(', ')] : [])].join(' · ')
}

/** How each exercise has grown, the workouts done, and the backup file. */
export function HistoryPage() {
  const sessions = useSessions()
  const plan = usePlan()
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  if (sessions === undefined || plan === undefined) return <SkeletonList rows={5} rowClassName="h-14" />
  const grown = growth(sessions)
  const remove = async (s: WorkoutSession) => {
    await deleteSession(s.id)
    trigger('Allenamento eliminato', () => restoreSession(s))
  }
  return (
    <div>
      <PageHeader
        emoji="🤸"
        title="Storico"
        back={{ to: '/esercizi/allenamento', label: 'Allenamento' }}
        {...(sessions.length === 0 && { subtitle: 'Qui trovi gli allenamenti fatti.' })}
      />
      {grown.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Esercizio per esercizio</h2>
          <div className={FOLD_CARD}>
            {grown.map((g) => {
              const now = entryText(g.times[0]!.entry)
              const first = entryText(g.times[g.times.length - 1]!.entry)
              return (
                <Fold key={g.id} title={g.name} summary={g.times.length === 1 ? '1 volta' : `${g.times.length} volte`}>
                  {g.times.length > 1 && (
                    <p className="mb-2">{first === now ? `Sempre ${now}.` : `Da ${first} a ${now}.`}</p>
                  )}
                  <ul className="space-y-1">
                    {g.times.map(({ at, entry }) => (
                      <li key={at}>
                        <span className={MUTED}>{date(at)}</span> {entryText(entry)}
                        {entry.effort && ` (${effortLabel(entry.effort).toLowerCase()})`}
                      </li>
                    ))}
                  </ul>
                </Fold>
              )
            })}
          </div>
        </section>
      )}
      {sessions.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold">Allenamenti fatti</h2>
          <div className={FOLD_CARD}>
            {sessions.toReversed().map((s) => (
              <Fold key={s.id} title={`${date(s.startedAt)}, ${s.title}`} summary={`${s.minutes} min`}>
                <ul className="space-y-1">
                  {s.entries.map((e) => (
                    <li key={e.id}>
                      {exerciseById(e.id)?.name ?? e.name}: {entryText(e)}
                    </li>
                  ))}
                </ul>
                <Button variant="danger" className="mt-3" onClick={() => void remove(s)}>
                  Elimina
                </Button>
              </Fold>
            ))}
          </div>
        </section>
      )}
      <Backup plan={plan} sessions={sessions} />
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}

const count = (n: number) => (n === 1 ? '1 allenamento fatto' : `${n} allenamenti fatti`)

function Backup({ plan, sessions }: { plan: WorkoutPlan | null; sessions: WorkoutSession[] }) {
  const [gear] = useGear()
  const [votes] = useVotes()
  const [message, setMessage] = useState('')
  const save = async () => {
    const now = new Date()
    const done = await saveTextFile(backupText({ plan, sessions, gear, votes }, now), `esercizi-${dayKey(now)}.json`, {
      title: 'Backup di Esercizi',
      type: 'application/json',
    })
    if (done !== 'cancelled') setMessage('Backup salvato.')
  }
  const restore = async (file: File) => {
    try {
      const backup = parseBackup(await file.text())
      const ok = await confirm({
        title: 'Sostituire tutto con il backup?',
        body: `Nel file: ${count(backup.sessions.length)}${backup.plan ? ' e l’allenamento scelto' : ', nessun allenamento scelto'}.\n\nAdesso qui: ${count(sessions.length)}${plan ? ' e l’allenamento scelto' : ''}. Vengono sostituiti, con “Cosa hai” e i voti, anche sugli altri dispositivi se sincronizzi. Se non sei sicuro, salva prima un backup.`,
        confirmLabel: 'Sostituisci',
        danger: true,
      })
      if (!ok) return setMessage('Non è stato cambiato niente.')
      await replaceAll(backup.plan, backup.sessions)
      writeJSON(GEAR_KEY, backup.gear)
      writeJSON(VOTES_KEY, backup.votes)
      setMessage(`Ripristinato: ${count(backup.sessions.length)}.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Il file non si legge.')
    }
  }
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">Backup</h2>
      <div className={NOTICE}>
        <p>Un file con l’allenamento, lo storico, “Cosa hai” e i voti: per tenerne una copia o cambiare telefono.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => void save()}>Salva il backup</Button>
          <label className={`${buttonClass('ghost')} cursor-pointer focus-within:ring-2`}>
            Ripristina da un file
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void restore(file)
              }}
            />
          </label>
        </div>
        <p role="status" className="mt-2 min-h-5">
          {message}
        </p>
      </div>
    </section>
  )
}

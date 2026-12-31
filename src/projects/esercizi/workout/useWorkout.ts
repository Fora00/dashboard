import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { confirm } from '../../../lib/confirm'
import { db, type WorkoutPlan, type WorkoutRun, type WorkoutSession } from '../../../lib/db'
import { beginRun, closeRun } from '../../../lib/eserciziSync'
import { allowSound } from '../useCountdown'
import { sessionOf, startRun, type RunStart } from './run'

/** The plan in use: undefined = loading, null = none yet. */
export const usePlan = (): WorkoutPlan | null | undefined =>
  useLiveQuery(async () => (await db.eserciziPlan.get('plan')) ?? null)

/** The workouts done, oldest first. */
export const useSessions = (): WorkoutSession[] | undefined =>
  useLiveQuery(() => db.eserciziSessions.orderBy('startedAt').toArray())

/** The workout being done: undefined = loading, null = none. */
export const useRun = (): WorkoutRun | null | undefined =>
  useLiveQuery(async () => (await db.eserciziRun.get('current')) ?? null)

/** Starts the guided timer; one still open is saved first, after a question. Call it from a tap (it allows the sound). */
export function useStartRun(): (start: RunStart) => Promise<void> {
  const navigate = useNavigate()
  return async (start) => {
    allowSound()
    const open = await db.eserciziRun.get('current')
    if (open) {
      const session = sessionOf(open, Date.now())
      const ok = await confirm({
        title: 'C’è già un allenamento in corso',
        body: `“${open.title}” ${session ? 'viene chiuso: quello che hai fatto va nello storico.' : 'viene chiuso: non hai ancora fatto nessuna serie.'}`,
        confirmLabel: 'Comincia quello nuovo',
      })
      if (!ok) return
      await closeRun(session)
    }
    await beginRun(startRun(start, crypto.randomUUID(), Date.now()))
    void navigate('/esercizi/allenamento/in-corso')
  }
}

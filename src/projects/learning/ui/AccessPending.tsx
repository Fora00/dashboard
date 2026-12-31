import { useEffect, useState } from 'react'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { askGrants } from '../../../lib/learningAccess'
import { CourseLoading } from './CourseLoading'

/**
 * While it is not known which courses this viewer may see: a guest who has just signed in waits here, and is told when
 * the answer could not be fetched. The answer itself arrives through useCourseAccess, which then takes this away.
 */
export function AccessPending() {
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    void askGrants().then(
      (known) => live && setFailed(!known),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [attempt])
  if (failed)
    return (
      <div role="status" className="flex flex-col items-center gap-4">
        <EmptyState
          emoji="📡"
          title="Non riesco a leggere i corsi condivisi con te"
          hint="Serve la connessione solo la prima volta su questo dispositivo."
        />
        <Button
          onClick={() => {
            setFailed(false)
            setAttempt((n) => n + 1)
          }}
        >
          Riprova
        </Button>
      </div>
    )
  return (
    <div>
      <p role="status" className="mb-3 text-sm text-slate-600 dark:text-slate-400">
        Caricamento dei tuoi corsi…
      </p>
      <CourseLoading />
    </div>
  )
}

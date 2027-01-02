import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, buttonClass } from '../../components/Button'
import { Card } from '../../components/Card'
import { MUTED } from '../../components/text'
import { confirm } from '../../lib/confirm'
import { db, requestPersistentStorage, type TripPlan } from '../../lib/db'
import { runSafe } from '../../lib/runSafe'
import { ExternalLink } from './ExternalLink'
import { parseTripPlan, unpackTripPlan } from './tripPlan'

const dateText = (day: string) =>
  new Date(`${day}T12:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })

/** The plan imported for a trip: null = none, undefined while loading. */
export function useTripPlan(id: string): TripPlan | null | undefined {
  return useLiveQuery(async () => (await db.tripPlans.get(id)) ?? null, [id])
}

async function savePlan(plan: TripPlan) {
  await db.tripPlans.put(plan)
  // The only copy is here: ask the browser not to clear it when space runs low.
  await requestPersistentStorage().catch(() => false)
}

/** Imports the plan a link carries (?piano=), asking first if it would replace a different one. Returns the error, if any. */
export function useTripPlanFromLink(tripId: string, current: TripPlan | null | undefined): string {
  const [params, setParams] = useSearchParams()
  const [error, setError] = useState('')
  const handled = useRef('')
  const packed = params.get('piano')
  useEffect(() => {
    if (!packed || current === undefined || handled.current === packed) return
    handled.current = packed
    const load = async () => {
      try {
        const next = parseTripPlan(await unpackTripPlan(packed), tripId)
        const replaces = current !== null && JSON.stringify(current) !== JSON.stringify(next)
        const ok =
          !replaces ||
          (await confirm({
            title: 'Sostituire il programma?',
            body: 'Il link ne contiene uno diverso da quello che hai su questo dispositivo.',
            confirmLabel: 'Sostituisci',
          }))
        if (ok) await savePlan(next)
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Il programma nel link non si legge.')
      }
      setParams({}, { replace: true })
    }
    void load()
  }, [packed, current, tripId, setParams])
  return error
}

function FileButton({ label, tripId }: { label: string; tripId: string }) {
  const [error, setError] = useState('')
  const load = async (file: File) => {
    try {
      await savePlan(parseTripPlan(await file.text(), tripId))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Il file non si legge.')
    }
  }
  return (
    <>
      <label className={`${buttonClass()} cursor-pointer focus-within:ring-2`}>
        {label}
        <input
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void load(file)
          }}
        />
      </label>
      {error && (
        <p role="alert" className="order-last w-full text-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </>
  )
}

/** "Il tuo programma", on top of the guide once a file is imported. */
export function TripPlanCard({ plan }: { plan: TripPlan }) {
  const remove = async () => {
    const ok = await confirm({
      title: 'Togliere il programma?',
      body: 'Sparisce da questo dispositivo. Per riaverlo serve di nuovo il file.',
      confirmLabel: 'Togli',
      danger: true,
    })
    if (ok) await db.tripPlans.delete(plan.id)
  }
  return (
    <Card>
      <h2 className="text-lg font-semibold">Il tuo programma</h2>
      <p className="text-sm text-slate-600 first-letter:uppercase dark:text-slate-300">{dateText(plan.date)}</p>
      <ol className="mt-3 space-y-3">
        {plan.plan.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="w-12 shrink-0 font-semibold tabular-nums">{s.time}</span>
            <div className="min-w-0 flex-1 break-words">
              <p className="font-medium">{s.title}</p>
              {s.note && <p className="text-sm whitespace-pre-line text-slate-600 dark:text-slate-300">{s.note}</p>}
              {s.link && <ExternalLink href={s.link}>Apri il link</ExternalLink>}
            </div>
          </li>
        ))}
      </ol>
      {plan.notes.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 border-t border-slate-200 pt-3 pl-5 text-sm break-words dark:border-slate-700">
          {plan.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <FileButton label="Sostituisci" tripId={plan.id} />
        <Button variant="ghost" onClick={() => void runSafe(remove, 'Non è stato tolto')()}>
          Togli
        </Button>
      </div>
    </Card>
  )
}

/** At the end of the guide while there is no plan. */
export function TripPlanImport({ tripId }: { tripId: string }) {
  return (
    <Card>
      <h2 className="text-lg font-semibold">Il tuo programma</h2>
      <p className="mt-1 mb-3 text-sm">Hai un file .json con orari e note del viaggio? Importalo e lo trovi in cima.</p>
      <div className="flex flex-wrap items-center gap-2">
        <FileButton label="Importa il file" tripId={tripId} />
      </div>
      <p className={`mt-3 ${MUTED}`}>Resta su questo dispositivo: non viene inviato a nessuno.</p>
    </Card>
  )
}

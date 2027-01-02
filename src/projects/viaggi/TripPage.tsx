import type { ReactNode } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { ExternalLink } from './ExternalLink'
import { TripPlanCard, TripPlanImport, useTripPlan, useTripPlanFromLink } from './TripPlanBox'
import { TripRoute } from './TripRoute'
import { TRIPS } from './trips'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </Card>
  )
}

function Entries({ items }: { items: readonly { title: string; text: string }[] }) {
  return (
    <ul className="space-y-4">
      {items.map((x) => (
        <li key={x.title}>
          <h3 className="font-semibold">{x.title}</h3>
          <p>{x.text}</p>
        </li>
      ))}
    </ul>
  )
}

/** A trip's guide (/viaggi/:id), to read on the phone while walking; the visitor's own plan on top, if imported. */
export function TripPage() {
  const { id } = useParams()
  const trip = TRIPS.find((t) => t.id === id)
  const plan = useTripPlan(id ?? '')
  const linkError = useTripPlanFromLink(id ?? '', plan)
  if (!trip) return <Navigate to="/viaggi" replace />
  const { show } = trip
  return (
    <div>
      <PageHeader emoji={trip.emoji} title={trip.name} />
      <div className="space-y-4 leading-relaxed">
        {linkError && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {linkError}
          </p>
        )}
        {plan && <TripPlanCard plan={plan} />}

        <Section title="Mappa e percorso">
          <TripRoute route={trip.route} />
        </Section>

        <Section title={`La storia in ${trip.history.length} date`}>
          <ol className="space-y-3">
            {trip.history.map((h) => (
              <li key={h.when}>
                <p className="font-semibold tabular-nums">{h.when}</p>
                <p>{h.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Storie da raccontare lì">
          <Entries items={trip.stories} />
        </Section>

        <Section title="Cosa notare">
          <Entries items={trip.notice} />
        </Section>

        <Section title={`La mostra: ${show.title}`}>
          <p className="font-medium first-letter:uppercase">{show.until}</p>
          <p>{show.about}</p>
          <p className="mt-3">
            <strong>L’idea:</strong> {show.idea}
          </p>
          <p className="mt-3">
            <strong>Il filo:</strong> {show.path.join(' → ')}.
          </p>
          <h3 className="mt-5 mb-3 font-semibold">Opere a cui fermarsi</h3>
          <ul className="space-y-5">
            {show.works.map((w) => (
              <li key={w.title}>
                <h4 className="font-semibold">{w.title}</h4>
                <p>{w.text}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  <strong>{w.artist.name}</strong> ({w.artist.life}). {w.artist.story}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Prezzi e orari">
          <ul className="list-disc pl-5">
            {show.prices.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            ⚠️ {show.recheck}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-5">
            <ExternalLink href={show.site}>Sito della mostra</ExternalLink>
            <a
              href={`tel:${show.phone.replace(/\s/g, '')}`}
              className="inline-flex min-h-10 items-center underline decoration-dotted"
            >
              📞 {show.phone}
            </a>
          </div>
        </Section>

        {plan === null && <TripPlanImport tripId={trip.id} />}

        <Section title="Fonti">
          <ul>
            {trip.sources.map((s) => (
              <li key={s.label}>
                <ExternalLink href={s.url}>{s.label}</ExternalLink>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  )
}

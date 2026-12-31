import type { ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import { BodyMap } from './BodyMap'
import { exerciseById } from './exercises'
import { Figure } from './Figure'
import { bandText, equipmentText, useGear, weightText } from './gear'
import { CHIP, CHIP_OFF, CHIP_ON } from './chips'
import { holdOf } from './hold'
import { setById } from './sets'
import { adviceFor, sourcesOf, type Source } from './sources'
import { Timer } from './Timer'
import { toggleVote, useVotes } from './votes'
import { GROUP_LABELS, MUSCLE_LABELS, type Muscle } from './types'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function MuscleLinks({ label, muscles, dot }: { label: string; muscles: readonly Muscle[]; dot: string }) {
  if (muscles.length === 0) return null
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2">
      <span className="flex items-center gap-2 text-sm font-medium">
        <span aria-hidden="true" className={`size-3 rounded-full ${dot}`} />
        {label}:
      </span>
      {muscles.map((m) => (
        <Link
          key={m}
          to={`/esercizi?muscolo=${m}`}
          className={`inline-flex min-h-10 items-center rounded px-1 text-sm underline ${FOCUS_RING}`}
        >
          {MUSCLE_LABELS[m]}
        </Link>
      ))}
    </div>
  )
}

function SourceLink({ source }: { source: Source }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex min-h-10 items-center rounded text-sm underline ${FOCUS_RING}`}
    >
      {source.label}
      {source.english && ' (in inglese)'}
    </a>
  )
}

/** One exercise: drawings, steps, muscles, mistakes, variants. */
export function Esercizio() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const e = exerciseById(id)
  // Opened from a set (?set=) or from one's own workout (?da=allenamento): back goes there.
  const [params] = useSearchParams()
  const set = setById(params.get('set'))
  const back = set
    ? { to: `/esercizi/set/${set.id}`, label: set.name }
    : params.get('da') === 'allenamento'
      ? { to: '/esercizi/allenamento', label: 'Allenamento' }
      : undefined
  const [gear] = useGear()
  const [votes, setVotes] = useVotes()
  if (!e) {
    return (
      <div>
        <PageHeader emoji="🤸" title="Esercizio non trovato" />
        <p className="text-sm">Questo esercizio non c’è.</p>
      </div>
    )
  }
  const sources = sourcesOf(e.id)
  const hold = holdOf(e.dose)
  return (
    <div>
      <PageHeader emoji="🤸" title={e.name} subtitle={e.summary} {...(back && { back })} />
      <p className={MUTED}>
        {e.groups.map((g) => GROUP_LABELS[g]).join(' · ')} · {equipmentText(e)}
      </p>
      <ol className="mt-3 grid grid-cols-2 gap-3">
        {e.positions.map((p, i) => (
          <li
            key={p.label}
            className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-800"
          >
            <Figure position={p} name={e.name} />
            <p className="mt-1 text-center text-sm">
              <span className="font-semibold">{i + 1}.</span> {p.label}
            </p>
          </li>
        ))}
      </ol>
      <Section title="Come si fa">
        <ol className="list-decimal space-y-2 pl-5">
          {e.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="mt-3 text-sm">
          <span className="font-semibold">Quanto:</span> {e.dose}
        </p>
        {hold && <Timer key={e.id} seconds={hold.seconds} perSide={hold.perSide} />}
        {e.band && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">Elastico:</span>{' '}
            {bandText({ band: e.band, shortLoop: e.shortLoop === true }, gear)}
          </p>
        )}
        {e.weight && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">Peso:</span> {weightText(e.weight, gear)}
          </p>
        )}
      </Section>
      <Section title={e.stretch ? 'Muscoli che si allungano' : 'Muscoli'}>
        <BodyMap primary={e.primary} secondary={e.secondary} onPick={(m) => navigate(`/esercizi?muscolo=${m}`)} />
        <MuscleLinks label="Principali" muscles={e.primary} dot="bg-rose-600 dark:bg-rose-500" />
        <MuscleLinks label="Secondari" muscles={e.secondary} dot="bg-rose-300 dark:bg-rose-300/60" />
      </Section>
      <Section title="Errori comuni">
        <ul className="list-disc space-y-1 pl-5">
          {e.mistakes.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Section>
      <Section title="Varianti">
        <p>
          <span className="font-semibold">Più facile:</span> {e.easier}
        </p>
        <p className="mt-2">
          <span className="font-semibold">Più difficile:</span> {e.harder}
        </p>
      </Section>
      <Section title="Quando fermarsi">
        <p>{e.stop}</p>
      </Section>
      <Section title="Vale sempre">
        <ul className="list-disc space-y-1 pl-5">
          {adviceFor(e).map((a) => (
            <li key={a.text}>
              {a.text} <SourceLink source={a.source} />
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Fonti">
        <p className={MUTED}>Testo confrontato con queste pagine (serve internet):</p>
        <ul className="mt-1">
          {sources.map((s) => (
            <li key={s.url}>
              <SourceLink source={s} />
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Com’è per te?">
        <div className="flex flex-wrap gap-2">
          {(['up', 'down'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={votes[e.id] === v}
              onClick={() => setVotes(toggleVote(votes, e.id, v))}
              className={`${CHIP} ${votes[e.id] === v ? CHIP_ON : CHIP_OFF}`}
            >
              {v === 'up' ? '👍 Mi piace' : '👎 Scarta'}
            </button>
          ))}
        </div>
        <p role="status" className={`${MUTED} mt-2`}>
          {votes[e.id] === 'down'
            ? 'Scartato: non compare più nella lista. Tocca di nuovo per rimetterlo.'
            : 'Se lo scarti sparisce dalla lista, solo su questo dispositivo.'}
        </p>
      </Section>
      <p className={`${MUTED} mt-6`}>Indicazioni generali: non sostituiscono un istruttore o un fisioterapista.</p>
    </div>
  )
}

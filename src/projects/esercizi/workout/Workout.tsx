import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, buttonClass } from '../../../components/Button'
import { FOCUS_RING } from '../../../components/focus'
import { PageHeader } from '../../../components/PageHeader'
import { SegmentedTabs } from '../../../components/SegmentedTabs'
import { SkeletonList } from '../../../components/Skeleton'
import { MUTED } from '../../../components/text'
import { confirm } from '../../../lib/confirm'
import { weekStart } from '../../../lib/dates'
import type { WorkoutKey, WorkoutPlan, WorkoutPlanItem, WorkoutSession } from '../../../lib/db'
import { acceptDose, editWorkout, replaceExercise, savePlan, sync } from '../../../lib/eserciziSync'
import { SOLO_PAGE } from '../../../lib/soloPage'
import { useGuestViewer } from '../../../lib/useGuestViewer'
import { useToday } from '../../../lib/useToday'
import { exerciseById } from '../exercises'
import { Figure } from '../Figure'
import { gearSummary, useGear } from '../gear'
import { GearPicker } from '../GearPicker'
import type { Exercise } from '../types'
import { useVotes } from '../votes'
import { fitToday, GOALS, MAX_DAYS, proposePlan, shorten, usable, type BuildContext, type PlanChoice } from './build'
import { amountsText } from './dose'
import { loadText } from './load'
import { chip, MinutesPicker, NOTICE } from './parts'
import { PlanEditor } from './PlanEditor'
import { lastTime, nextDose, suggest, type Suggestion } from './progress'
import { runItem, stepsOf, stepsSeconds } from './run'
import { usePlan, useRun, useSessions, useStartRun } from './useWorkout'

// One's own workout (ES16): proposed by build.ts, changed by hand, done with the guided timer (RunPage.tsx).

export function Workout() {
  const plan = usePlan()
  const sessions = useSessions()
  const run = useRun()
  const guest = useGuestViewer()
  const [choosing, setChoosing] = useState(false)
  const loading = plan === undefined || sessions === undefined || run === undefined
  return (
    <div>
      {/* The solo app and guests keep everything on the device: no sync to talk about. */}
      <PageHeader emoji="🤸" title="Il mio allenamento" sync={SOLO_PAGE || guest ? undefined : sync} />
      {run && (
        <Link
          to="/esercizi/allenamento/in-corso"
          className={`${NOTICE} mb-4 flex min-h-12 items-center justify-between gap-3 ${FOCUS_RING}`}
        >
          <span>
            <span className="font-semibold">▶ Riprendi</span> {run.title}, lasciato a metà
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      )}
      {loading ? (
        <SkeletonList rows={5} rowClassName="h-14" />
      ) : plan === null || choosing ? (
        <Choose plan={plan} onDone={() => setChoosing(false)} />
      ) : (
        <Today plan={plan} sessions={sessions} onChoose={() => setChoosing(true)} />
      )}
      <Link to="/esercizi/allenamento/storico" className={`${buttonClass('ghost')} mt-6`}>
        📈 Storico e backup
      </Link>
      <p className={`${MUTED} mt-6`}>
        Leggi “Quando fermarsi” di ogni esercizio. Indicazioni generali: non sostituiscono un istruttore o un
        fisioterapista.
      </p>
    </div>
  )
}

const DAYS = Array.from({ length: MAX_DAYS }, (_, i) => i + 1)

/** Goal, days, minutes and equipment: then the proposal. */
function Choose({ plan, onDone }: { plan: WorkoutPlan | null; onDone: () => void }) {
  const [choice, setChoice] = useState<PlanChoice>({
    goal: plan?.goal ?? 'forza',
    days: plan?.days ?? 3,
    minutes: plan?.minutes ?? 30,
  })
  const [gear, setGear] = useGear()
  const [gearOpen, setGearOpen] = useState(false)
  const [votes] = useVotes()
  const propose = async () => {
    if (
      plan &&
      !(await confirm({
        title: 'Nuova proposta al posto di questa?',
        body: 'Le modifiche fatte a mano agli allenamenti si perdono. Lo storico resta.',
        confirmLabel: 'Sostituisci',
      }))
    )
      return
    await savePlan({ ...choice, workouts: proposePlan(choice, { gear, votes }) })
    onDone()
  }
  return (
    <div className="space-y-5">
      <div role="radiogroup" aria-label="Obiettivo">
        <p className="mb-2 text-sm font-semibold">Obiettivo</p>
        <div className="grid gap-2">
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={choice.goal === g.id}
              onClick={() => setChoice({ ...choice, goal: g.id })}
              className={`${chip(choice.goal === g.id)} py-2 text-left`}
            >
              <span className="block font-semibold">
                {choice.goal === g.id && '✓ '}
                {g.label}
              </span>
              <span className="block font-normal">{g.text}</span>
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Giorni a settimana">
        <p className="mb-2 text-sm font-semibold">Giorni a settimana</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={choice.days === d}
              onClick={() => setChoice({ ...choice, days: d })}
              className={`${chip(choice.days === d)} min-w-11`}
            >
              {d}
            </button>
          ))}
        </div>
        <p className={`${MUTED} mt-2`}>
          {choice.days === 1
            ? 'Un allenamento solo, con tutto il corpo.'
            : choice.goal === 'mobilita'
              ? 'Due allenamenti, A e B, da alternare.'
              : choice.days > 3
                ? 'Due allenamenti da alternare, ognuno con una parte del corpo: così i muscoli riposano un giorno.'
                : 'Due allenamenti da alternare, A e B, ognuno con tutto il corpo. Lascia un giorno di riposo in mezzo.'}
          {choice.goal === 'arrampicata' && ' Conta anche i giorni in cui arrampichi.'}
        </p>
      </div>
      <MinutesPicker
        label="Quanto dura"
        minutes={choice.minutes}
        onChange={(minutes) => setChoice({ ...choice, minutes })}
      />
      <div>
        <button
          type="button"
          aria-expanded={gearOpen}
          onClick={() => setGearOpen(!gearOpen)}
          className={`${chip(gearOpen)} w-full py-2 text-left`}
        >
          <span className="font-semibold">Cosa hai:</span> {gear ? gearSummary(gear) : 'non detto, solo corpo libero'}
        </button>
        {gearOpen && <GearPicker gear={gear} onChange={setGear} />}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-12" onClick={() => void propose()}>
          Proponi l’allenamento
        </Button>
        {plan && (
          <Button variant="ghost" className="min-h-12" onClick={onDone}>
            Annulla
          </Button>
        )}
      </div>
      <p className={MUTED}>
        Prima il riscaldamento, poi un esercizio per ogni parte del corpo: i tuoi 👍 per primi, mai i 👎, niente che
        chieda attrezzi che non hai, niente di avanzato. Poi cambi quello che vuoi.
      </p>
    </div>
  )
}

/** A and B in turn. */
const nextKey = (plan: WorkoutPlan, sessions: readonly WorkoutSession[]): WorkoutKey => {
  const last = sessions.findLast((s) => s.workout !== null)?.workout
  return plan.workouts.find((w) => w.key !== last)?.key ?? plan.workouts[0]!.key
}

function Today({
  plan,
  sessions,
  onChoose,
}: {
  plan: WorkoutPlan
  sessions: readonly WorkoutSession[]
  onChoose: () => void
}) {
  const [gear] = useGear()
  const [votes] = useVotes()
  const today = useToday()
  const start = useStartRun()
  const next = nextKey(plan, sessions)
  const [picked, setPicked] = useState<WorkoutKey | null>(null)
  const [minutes, setMinutes] = useState(plan.minutes)
  const [editing, setEditing] = useState(false)
  const key = plan.workouts.some((w) => w.key === picked) ? picked! : next
  const planned = plan.workouts.find((w) => w.key === key)?.items ?? []

  const doseOf = (e: Exercise, sets: number, warmup: boolean) =>
    warmup
      ? nextDose(e, sets, null, undefined, gear)
      : nextDose(e, sets, lastTime(sessions, e.id), plan.adjust[e.id], gear)
  const ctx: BuildContext = { gear, votes, amountOf: (e) => doseOf(e, 1, false).amounts[0]! }
  const fits = (i: WorkoutPlanItem) => {
    const e = exerciseById(i.id)
    return e !== undefined && usable(e, ctx)
  }
  const items = fitToday(plan, key, planned.filter(fits), minutes, ctx).map((i) => {
    const e = exerciseById(i.id)!
    return { e, plan: i, run: runItem(e, i.warmup, doseOf(e, i.sets, i.warmup)) }
  })
  const out = planned.filter((i) => !fits(i))
  const total = Math.round(stepsSeconds(stepsOf(items.map((i) => i.run))) / 60)
  // Read again at midnight, with `today`.
  const now = Math.max(Date.parse(`${today}T12:00:00`), sessions[sessions.length - 1]?.endedAt ?? 0)
  const hints = items.flatMap(({ e, plan: i }) => {
    const last = lastTime(sessions, e.id)
    if (i.warmup || (last && (plan.adjust[e.id]?.at ?? 0) > last.at)) return []
    const s = suggest(e, last, { gear, votes, now, taken: planned.map((p) => p.id) })
    return s ? [{ e, s }] : []
  })
  const week = sessions.filter((s) => s.workout !== null && weekStart(s.day) === weekStart(today)).length
  const two = plan.workouts.length > 1

  return (
    <div>
      <p className="mb-3 text-sm">
        <span className="font-semibold">{GOALS.find((g) => g.id === plan.goal)?.label}</span>. Questa settimana: {week}{' '}
        di {plan.days}.
      </p>
      {two && (
        <div className="mb-4">
          <SegmentedTabs
            label="Quale allenamento"
            kind="choice"
            options={plan.workouts.map((w) => ({
              id: w.key,
              label: `${w.key}${w.key === next ? ' · tocca a lui' : ''}`,
            }))}
            value={key}
            onChange={setPicked}
          />
        </div>
      )}
      <MinutesPicker label="Quanto tempo hai oggi" minutes={minutes} onChange={setMinutes} />
      <Button
        className="mt-4 min-h-12 w-full text-base"
        disabled={items.length === 0}
        onClick={() =>
          void start({
            title: two ? `Allenamento ${key}` : 'Allenamento',
            workout: key,
            setId: null,
            minutes,
            items: items.map((i) => i.run),
          })
        }
      >
        ▶ Comincia: {minutes} minuti
      </Button>
      <p className={`${MUTED} mt-2`}>
        Esercizi per circa {total} {total === 1 ? 'minuto' : 'minuti'}, contando le pause e il tempo per cambiare
        posizione.
      </p>
      {total > minutes + 1 && (
        <div className={`${NOTICE} mt-3`}>
          <p>
            Così dura circa {total} minuti, più dei {minutes} che hai scelto.
          </p>
          <Button
            variant="ghost"
            className="mt-2"
            onClick={() => void editWorkout(key, (list) => shorten(list, minutes, ctx))}
          >
            Accorcia a {minutes} minuti
          </Button>
        </div>
      )}
      {hints.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-lg font-semibold">Consigli</h2>
          <ul className="grid gap-2">
            {hints.map(({ e, s }) => (
              <Hint key={e.id} e={e} s={s} />
            ))}
          </ul>
        </section>
      )}
      <section className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            {minutes === plan.minutes ? 'Gli esercizi' : 'Gli esercizi di oggi'}
          </h2>
          <Button variant="ghost" aria-pressed={editing} onClick={() => setEditing(!editing)}>
            {editing ? 'Fine' : 'Modifica'}
          </Button>
        </div>
        {editing ? (
          <PlanEditor workout={key} items={planned} ctx={ctx} />
        ) : (
          <ol className="grid gap-3">
            {items.map(({ e, plan: i, run }) => {
              const last = e.positions[e.positions.length - 1]
              return (
                <li key={e.id}>
                  <Link
                    to={`/esercizi/${e.id}?da=allenamento`}
                    className={`flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800 ${FOCUS_RING}`}
                  >
                    <span className="w-24 shrink-0" aria-hidden="true">
                      {last && <Figure position={last} name={e.name} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{e.name}</span>
                      <span className="block text-sm">
                        {amountsText(run.amounts, run.unit, run.per)}
                        {run.load && ` · ${loadText(run.load)}`}
                      </span>
                      {i.warmup && <span className={`${MUTED} block`}>Riscaldamento</span>}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
        {!editing && out.length > 0 && (
          <p className={`${MUTED} mt-2`}>
            Lasciati fuori: {out.map((i) => i.name).join(', ')} (scartati, senza l’attrezzo o non più nella raccolta).
          </p>
        )}
        {editing && minutes !== plan.minutes && (
          <p className={`${MUTED} mt-2`}>
            Stai cambiando l’allenamento da {plan.minutes} minuti, non solo quello di oggi.
          </p>
        )}
      </section>
      <Button variant="ghost" className="mt-4" onClick={onChoose}>
        Cambia obiettivo, giorni o durata
      </Button>
    </div>
  )
}

function Hint({ e, s }: { e: Exercise; s: Suggestion }) {
  const { change } = s
  const swap = change && 'swap' in change ? exerciseById(change.swap) : undefined
  return (
    <li className={NOTICE}>
      <p>
        <span className="font-semibold">
          {s.kind === 'up' ? '⬆ Più su' : '⬇ Più giù'}, {e.name}
        </span>
      </p>
      <p className="mt-1">{s.text}</p>
      <p className={`${MUTED} mt-1`}>{s.reason}</p>
      {change && (
        <Button
          variant="ghost"
          className="mt-2"
          aria-label={`Fallo: ${e.name}, ${s.text}`}
          onClick={() => void (swap ? replaceExercise(e.id, swap) : 'amount' in change && acceptDose(e.id, change))}
        >
          Va bene
        </Button>
      )}
    </li>
  )
}

import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, buttonClass } from '../../../components/Button'
import { Fold, FOLD_CARD } from '../../../components/Fold'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import { MUTED } from '../../../components/text'
import { confirm } from '../../../lib/confirm'
import type { WorkoutRun } from '../../../lib/db'
import { closeRun, moveRun } from '../../../lib/eserciziSync'
import { useWakeLock } from '../../../lib/useWakeLock'
import { exerciseById } from '../exercises'
import { Figure } from '../Figure'
import { useGear } from '../gear'
import { allowSound, clock, endSound, ring, useCountdown } from '../useCountdown'
import { amountsText } from './dose'
import { loadText } from './load'
import { AmountStepper, EffortChips, LoadSelect, NOTICE } from './parts'
import {
  advance,
  editDone,
  editItem,
  extend,
  finish,
  pause,
  rate,
  reopen,
  resume,
  SEEN_EVERY_MS,
  sessionOf,
  skip,
  stepsOf,
  timeLeft,
  wake,
} from './run'
import { useRun } from './useWorkout'

// The guided workout (ES16): one step at a time, the countdowns, and the check at the end before it goes into the
// history. The state is in Dexie (run.ts), so leaving the page or closing the app loses nothing.

const BACK = { to: '/esercizi/allenamento', label: 'Allenamento' }

const move = (change: (run: WorkoutRun, now: number) => WorkoutRun) => void moveRun((r) => change(r, Date.now()))

export function RunPage() {
  const run = useRun()
  useEffect(() => endSound, [])
  if (run === undefined) return <SkeletonList rows={4} rowClassName="h-20" />
  if (run === null)
    return (
      <div>
        <PageHeader emoji="🤸" title="Nessun allenamento in corso" back={BACK} />
        <Link to="/esercizi/allenamento" className={buttonClass()}>
          Scegli l’allenamento
        </Link>
      </div>
    )
  return run.finishedAt === null ? <Guide run={run} /> : <Check run={run} />
}

/** A countdown that ended while the page was away does not ring on return. */
const ringIfNow = (endAt: number) => {
  if (Date.now() - endAt < 2000) ring()
}

function Guide({ run }: { run: WorkoutRun }) {
  const [gear] = useGear()
  const paused = run.pausedAt !== null
  const steps = stepsOf(run.items)
  const step = steps[run.step]!
  const item = run.items[step.item]!
  const exercise = exerciseById(item.id)
  useWakeLock(!paused)

  const stepLeft = useCountdown(run.stepEndsAt, () => {
    ringIfNow(run.stepEndsAt!)
    move((r, now) => advance(r, run.step, now))
  })
  const totalEnd = run.startedAt + run.pausedMs + run.minutes * 60_000
  const totalLeft = useCountdown(paused || run.timeUp !== 'no' ? null : totalEnd, () => {
    ringIfNow(totalEnd)
    void moveRun((r) => {
      const now = wake(r, Date.now())
      return now.pausedAt === null && now.timeUp === 'no' ? { ...now, timeUp: 'ask' } : now
    })
  })
  const total = run.timeUp !== 'no' ? 0 : paused ? Math.max(0, timeLeft(run, 0)) : totalLeft

  useEffect(() => {
    if (paused) return
    const alive = () => {
      if (document.visibilityState === 'visible') move(wake)
    }
    alive()
    const timer = setInterval(alive, SEEN_EVERY_MS)
    document.addEventListener('visibilitychange', alive)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', alive)
    }
  }, [paused])

  const sets = item.amounts.length
  const nextSet = step.kind === 'rest' ? step.set + 1 : step.set
  const side =
    (step.kind === 'work' || step.kind === 'switch') && item.unit === 'seconds' && item.sides > 1
      ? `, ${item.per.replace('per ', '')} ${step.side} di ${item.sides}`
      : ''
  const heading = {
    change: step.item === 0 ? 'Si comincia da' : 'Adesso',
    work: `Serie ${step.set + 1} di ${sets}${side}`,
    switch: 'Cambia lato',
    rest: 'Riposo',
  }[step.kind]
  const counting = run.stepEndsAt !== null || run.stepLeft !== null
  const next = run.items[step.item + 1]
  // What was just done: this exercise's last set while resting, the exercise before while changing.
  const before = step.kind === 'rest' ? step.item : step.kind === 'change' ? step.item - 1 : -1
  const editable = step.kind === 'change' || step.kind === 'rest' || (step.kind === 'work' && item.unit !== 'seconds')

  return (
    <div>
      <PageHeader emoji="🤸" title={run.title} back={BACK} />
      <div className={`${NOTICE} mb-3 flex items-center justify-between gap-3`}>
        <span>
          Esercizio {step.item + 1} di {run.items.length}
        </span>
        <span>
          Restano{' '}
          <span role="timer" aria-label="Tempo totale rimasto" className="text-lg font-semibold tabular-nums">
            {clock(total)}
          </span>
        </span>
      </div>
      {run.timeUp !== 'no' && (
        <div role="alert" className={`${NOTICE} mb-3`}>
          <p className="font-semibold">⏰ Tempo finito</p>
          {run.timeUp === 'ask' && (
            <>
              <p className="mt-1">Quello che hai fatto resta. Puoi chiudere qui o finire gli esercizi rimasti.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button onClick={() => move(finish)}>Chiudi qui</Button>
                <Button variant="ghost" onClick={() => void moveRun((r) => ({ ...r, timeUp: 'on' }))}>
                  Continua
                </Button>
              </div>
            </>
          )}
        </div>
      )}
      <section aria-label="Adesso" className={`${NOTICE} text-center text-base`}>
        <p aria-live="polite">
          <span className="font-semibold">{heading}</span>
          {(step.kind === 'change' || step.kind === 'rest') && (
            <span className={`${MUTED} block`}>
              {step.kind === 'change' ? 'Mettiti in posizione' : `Poi la serie ${nextSet + 1} di ${sets}`}
            </span>
          )}
        </p>
        <h2 className="mt-1 text-xl font-semibold">{exercise?.name ?? item.name}</h2>
        <p className="text-sm">
          {amountsText(item.amounts, item.unit, item.per)}
          {item.load && ` · ${loadText(item.load)}`}
          {item.warmup && ' · riscaldamento'}
        </p>
        {counting && (
          <p role="timer" aria-label="Tempo di questo passo" className="my-2 text-6xl font-semibold tabular-nums">
            {clock(paused ? (run.stepLeft ?? 0) : stepLeft)}
          </p>
        )}
        {paused && <p className="my-2 font-semibold">⏸ In pausa</p>}
        {step.kind === 'rest' && <p className={MUTED}>La prossima serie:</p>}
        {editable && (
          <div className="my-3 flex flex-wrap items-center justify-center gap-2">
            <AmountStepper
              label={`Serie ${nextSet + 1}`}
              amount={item.amounts[nextSet]!}
              unit={item.unit}
              per={item.per}
              onChange={(amount) => void moveRun((r) => editItem(r, step.item, { set: nextSet, amount }))}
            />
            <LoadSelect
              id={item.id}
              load={item.load}
              gear={gear}
              label="Carico"
              onChange={(load) => void moveRun((r) => editItem(r, step.item, { load }))}
            />
          </div>
        )}
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {paused ? (
            <Button
              className="min-h-12 min-w-40"
              onClick={() => {
                allowSound()
                move(resume)
              }}
            >
              Riprendi
            </Button>
          ) : (
            <Button
              className="min-h-12 min-w-40"
              onClick={() => {
                allowSound()
                move((r, now) => advance(r, run.step, now))
              }}
            >
              {step.kind === 'work' ? 'Fatto' : step.kind === 'rest' ? 'Salta il riposo' : 'Pronto'}
            </Button>
          )}
          {step.kind === 'rest' && (
            <Button variant="ghost" className="min-h-12" onClick={() => void moveRun((r) => extend(r, 15_000))}>
              +15 s
            </Button>
          )}
          {!paused && (
            <Button variant="ghost" className="min-h-12" onClick={() => move(pause)}>
              Pausa
            </Button>
          )}
        </div>
      </section>
      <div className="mt-3 flex flex-wrap gap-2">
        {(step.kind === 'work' || step.kind === 'switch') && (
          <Button variant="ghost" onClick={() => move((r, now) => skip(r, now))}>
            Salta la serie
          </Button>
        )}
        <Button variant="ghost" onClick={() => move((r, now) => skip(r, now, true))}>
          Salta l’esercizio
        </Button>
        <Button variant="danger" onClick={() => move(finish)}>
          Fermati
        </Button>
      </div>
      {before >= 0 && <Before run={run} item={before} whole={step.kind === 'change'} />}
      {exercise ? (
        <>
          <ol className="mt-4 grid grid-cols-2 gap-3">
            {exercise.positions.map((p) => (
              <li
                key={p.label}
                className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-800"
              >
                <Figure position={p} name={exercise.name} />
                <p className="mt-1 text-center text-sm">{p.label}</p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm">
            <span className="font-semibold">Quando fermarsi:</span> {exercise.stop}
          </p>
          <div className={`${FOLD_CARD} mt-3`}>
            <Fold title="Come si fa">
              <ol className="list-decimal space-y-1 pl-5">
                {exercise.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </Fold>
          </div>
        </>
      ) : null}
      <p className={`${MUTED} mt-4`}>
        {next ? `Dopo: ${exerciseById(next.id)?.name ?? next.name}.` : 'È l’ultimo esercizio.'} Indicazioni generali:
        non sostituiscono un istruttore o un fisioterapista.
      </p>
    </div>
  )
}

/** What was just done: correct it, and say how it was once the exercise is over. */
function Before({ run, item, whole }: { run: WorkoutRun; item: number; whole: boolean }) {
  const { id, name, unit, per, warmup } = run.items[item]!
  const { sets, effort } = run.done[item]!
  const last = sets.length - 1
  const set = sets[last]
  if (!set) return null
  const title = exerciseById(id)?.name ?? name
  return (
    <section className={`${NOTICE} mt-3`}>
      <p className="mb-2">
        <span className="font-semibold">Appena fatto:</span> {title}, serie {last + 1}
      </p>
      <AmountStepper
        label={`Serie ${last + 1} fatta`}
        amount={set.amount}
        unit={unit}
        per={per}
        onChange={(amount) => void moveRun((r) => editDone(r, item, last, { amount }))}
      />
      {whole && !warmup && (
        <div className="mt-3">
          <p className="mb-2">Com’è andata?</p>
          <EffortChips name={title} effort={effort} onChange={(e) => void moveRun((r) => rate(r, item, e))} />
        </div>
      )}
    </section>
  )
}

/** The end: look over the sets, then save. */
function Check({ run }: { run: WorkoutRun }) {
  const [gear] = useGear()
  const navigate = useNavigate()
  const session = sessionOf(run, run.finishedAt ?? 0)
  const left = run.step < stepsOf(run.items).length
  const close = async (save: boolean) => {
    await closeRun(save ? sessionOf(run, Date.now()) : null)
    void navigate('/esercizi/allenamento', { replace: true })
  }
  const discard = async () => {
    const ok = await confirm({
      title: 'Buttare via questo allenamento?',
      body: 'Le serie fatte non vanno nello storico.',
      confirmLabel: 'Butta via',
      danger: true,
    })
    if (ok) await close(false)
  }
  const again = left && (
    <Button variant="ghost" className="min-h-12" onClick={() => void moveRun(reopen)}>
      Torna all’allenamento
    </Button>
  )
  if (!session)
    return (
      <div>
        <PageHeader
          emoji="🤸"
          title={run.title}
          subtitle="Nessuna serie fatta: non c’è niente da salvare."
          back={BACK}
        />
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-12" onClick={() => void close(false)}>
            Chiudi
          </Button>
          {again}
        </div>
      </div>
    )
  const count = session.entries.reduce((n, e) => n + e.sets.length, 0)
  return (
    <div>
      <PageHeader
        emoji="🤸"
        title={left ? 'Fermato qui' : 'Finito!'}
        subtitle={`${run.title}: ${count} serie in ${session.minutes} ${session.minutes === 1 ? 'minuto' : 'minuti'}.`}
        back={BACK}
      />
      <p className="mb-3 text-sm">Controlla e salva: la prossima volta si riparte da qui.</p>
      <ul className="grid gap-3">
        {run.items.map((i, n) => {
          const { sets, effort } = run.done[n]!
          if (sets.length === 0) return null
          const name = exerciseById(i.id)?.name ?? i.name
          return (
            <li key={i.id} className={NOTICE}>
              <p className="mb-2 font-semibold">
                {name}
                {i.warmup && <span className={MUTED}> riscaldamento</span>}
              </p>
              <ul className="space-y-2">
                {sets.map((s, k) => (
                  // Sets have no identity of their own: their place is what they are.
                  <li key={k} className="flex flex-wrap items-center gap-2">
                    <AmountStepper
                      label={`${name}, serie ${k + 1}`}
                      amount={s.amount}
                      unit={i.unit}
                      per={i.per}
                      onChange={(amount) => void moveRun((r) => editDone(r, n, k, { amount }))}
                    />
                    <LoadSelect
                      id={i.id}
                      load={s.load}
                      gear={gear}
                      label={`${name}, carico della serie ${k + 1}`}
                      onChange={(load) => void moveRun((r) => editDone(r, n, k, { load }))}
                    />
                    <Button
                      variant="ghost"
                      aria-label={`${name}: togli la serie ${k + 1}`}
                      onClick={() => void moveRun((r) => editDone(r, n, k, { amount: 0 }))}
                    >
                      ✕
                    </Button>
                  </li>
                ))}
              </ul>
              {!i.warmup && (
                <div className="mt-3">
                  <EffortChips name={name} effort={effort} onChange={(e) => void moveRun((r) => rate(r, n, e))} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button className="min-h-12 min-w-32" onClick={() => void close(true)}>
          Salva
        </Button>
        {again}
        <Button variant="danger" className="min-h-12" onClick={() => void discard()}>
          Butta via
        </Button>
      </div>
    </div>
  )
}

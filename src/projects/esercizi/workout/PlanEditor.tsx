import { useState } from 'react'
import { Button } from '../../../components/Button'
import { INPUT } from '../../../components/field'
import { FOCUS_RING } from '../../../components/focus'
import { Sheet } from '../../../components/Sheet'
import { MUTED } from '../../../components/text'
import type { WorkoutKey, WorkoutPlanItem } from '../../../lib/db'
import { editWorkout } from '../../../lib/eserciziSync'
import { exerciseById, searchExercises } from '../exercises'
import { equipmentText } from '../gear'
import { MUSCLE_LABELS, type Exercise } from '../types'
import { alternatives, MAX_SETS, planItem, usable, type BuildContext } from './build'
import { ADVANCED } from './catalog'
import { NOTICE } from './parts'

/** Change a planned workout by hand: order, sets, swap, remove, add. Every tap is saved. */
export function PlanEditor({
  workout,
  items,
  ctx,
}: {
  workout: WorkoutKey
  items: readonly WorkoutPlanItem[]
  ctx: BuildContext
}) {
  /** Which sheet is open: an exercise to swap, or 'add'. */
  const [open, setOpen] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const taken = items.map((i) => i.id)
  const edit = (change: (list: WorkoutPlanItem[]) => WorkoutPlanItem[]) => void editWorkout(workout, change)
  const patch = (id: string, sets: number) => edit((list) => list.map((i) => (i.id === id ? { ...i, sets } : i)))
  const shift = (id: string, by: 1 | -1) =>
    edit((list) => {
      const at = list.findIndex((i) => i.id === id)
      const other = list[at + by]
      const mine = list[at]
      if (!mine || !other) return list
      return list.map((i, n) => (n === at ? other : n === at + by ? mine : i))
    })
  const choose = (e: Exercise) => {
    edit((list) => {
      if (list.some((i) => i.id === e.id)) return list
      if (open === 'add') return [...list, planItem(e)]
      return list.map((i) => (i.id === open ? { ...planItem(e, i.warmup), sets: i.warmup ? 1 : i.sets } : i))
    })
    setOpen(null)
  }
  const found =
    open === null
      ? []
      : open === 'add' || query.trim() !== ''
        ? searchExercises(query).filter((e) => usable(e, ctx) && !taken.includes(e.id))
        : alternatives(open, taken, ctx)
  const swapping = open !== null && open !== 'add' ? items.find((i) => i.id === open) : undefined

  return (
    <div>
      <ol className="grid gap-3">
        {items.map((i, n) => {
          const e = exerciseById(i.id)
          const problem = !e
            ? 'Non è più nella raccolta: cambialo o toglilo.'
            : usable(e, ctx)
              ? null
              : ctx.votes[e.id] === 'down'
                ? '👎 Scartato: resta fuori finché non lo cambi.'
                : 'Ti manca l’attrezzo: resta fuori finché non lo cambi.'
          const name = e?.name ?? i.name
          return (
            <li key={i.id} className={NOTICE}>
              <p className="font-semibold">
                {name}
                {i.warmup && <span className={MUTED}> riscaldamento</span>}
              </p>
              {problem && <p className="mt-1">⚠️ {problem}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  aria-label={`${name}: più su`}
                  disabled={n === 0}
                  onClick={() => shift(i.id, -1)}
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`${name}: più giù`}
                  disabled={n === items.length - 1}
                  onClick={() => shift(i.id, 1)}
                >
                  ↓
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`${name}: una serie in meno`}
                  disabled={i.sets <= 1}
                  onClick={() => patch(i.id, i.sets - 1)}
                >
                  −
                </Button>
                <span className="min-w-14 text-center">{i.sets} serie</span>
                <Button
                  variant="ghost"
                  aria-label={`${name}: una serie in più`}
                  disabled={i.sets >= MAX_SETS}
                  onClick={() => patch(i.id, i.sets + 1)}
                >
                  +
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`Cambia ${name}`}
                  onClick={() => {
                    setQuery('')
                    setOpen(i.id)
                  }}
                >
                  Cambia
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`Togli ${name}`}
                  onClick={() => edit((list) => list.filter((x) => x.id !== i.id))}
                >
                  ✕
                </Button>
              </div>
            </li>
          )
        })}
      </ol>
      <Button
        variant="ghost"
        className="mt-3"
        onClick={() => {
          setQuery('')
          setOpen('add')
        }}
      >
        + Aggiungi un esercizio
      </Button>
      <Sheet
        open={open !== null}
        onClose={() => setOpen(null)}
        title={swapping ? `Al posto di: ${swapping.name}` : 'Aggiungi un esercizio'}
      >
        <input
          type="search"
          aria-label="Cerca un esercizio o un muscolo"
          placeholder="Cerca un esercizio o un muscolo…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={INPUT}
        />
        {found.length === 0 && <p className="mt-3 text-sm">Nessun esercizio trovato: prova a cercare.</p>}
        <ul className="mt-3 grid gap-2">
          {found.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => choose(e)}
                className={`${NOTICE} min-h-11 w-full text-left ${FOCUS_RING}`}
              >
                <span className="block font-semibold">{e.name}</span>
                <span className={`${MUTED} block`}>
                  {e.primary.map((m) => MUSCLE_LABELS[m]).join(', ')} · {equipmentText(e)}
                  {ADVANCED.has(e.id) && ' · impegnativo'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}

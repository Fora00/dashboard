import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import { BodyMap } from './BodyMap'
import { searchExercises } from './exercises'
import { Figure } from './Figure'
import {
  EQUIPMENT,
  EQUIPMENT_LABELS,
  GROUP_LABELS,
  GROUPS,
  MUSCLE_LABELS,
  MUSCLES,
  type Equipment,
  type Group,
  type Muscle,
} from './types'

// Esercizi (ES1): the exercise library. Static typed data, read-only, offline, signed out, public.
// The filters live in the URL, so back from an exercise returns to the same list.

const CHIP = `min-h-10 rounded-lg border px-3 text-sm font-medium ${FOCUS_RING}`
const CHIP_ON = 'border-sky-500 bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100'
const CHIP_OFF =
  'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200'
const FIELD = `min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`

const oneOf = <T extends string>(list: readonly T[], v: string | null): T | undefined => list.find((x) => x === v)

export function Esercizi() {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const group = oneOf<Group>(GROUPS, params.get('gruppo'))
  const muscle = oneOf<Muscle>(MUSCLES, params.get('muscolo'))
  const equipment = oneOf<Equipment>(EQUIPMENT, params.get('attrezzo'))
  const [bodyOpen, setBodyOpen] = useState(muscle !== undefined)
  const list = searchExercises(query, { group, muscle, equipment })

  const set = (key: string, value: string | undefined) =>
    setParams(
      (cur) => {
        const next = new URLSearchParams(cur)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  return (
    <div>
      <PageHeader emoji="🤸" title="Esercizi" subtitle="A corpo libero o con gli elastici." />
      <input
        type="search"
        aria-label="Cerca un esercizio o un muscolo"
        placeholder="Cerca un esercizio o un muscolo…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={`w-full ${FIELD}`}
      />
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtri">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={group === g}
            onClick={() => set('gruppo', group === g ? undefined : g)}
            className={`${CHIP} ${group === g ? CHIP_ON : CHIP_OFF}`}
          >
            {GROUP_LABELS[g]}
          </button>
        ))}
        {EQUIPMENT.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={equipment === e}
            onClick={() => set('attrezzo', equipment === e ? undefined : e)}
            className={`${CHIP} ${equipment === e ? CHIP_ON : CHIP_OFF}`}
          >
            {EQUIPMENT_LABELS[e]}
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <select
          aria-label="Muscolo"
          value={muscle ?? ''}
          onChange={(e) => set('muscolo', e.target.value || undefined)}
          className={`min-w-0 flex-1 ${FIELD}`}
        >
          <option value="">Tutti i muscoli</option>
          {MUSCLES.map((m) => (
            <option key={m} value={m}>
              {MUSCLE_LABELS[m]}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-expanded={bodyOpen}
          onClick={() => setBodyOpen(!bodyOpen)}
          className={`${CHIP} shrink-0 ${bodyOpen ? CHIP_ON : CHIP_OFF}`}
        >
          Scegli sul corpo
        </button>
      </div>
      {bodyOpen && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/50">
          <BodyMap
            primary={muscle ? [muscle] : []}
            secondary={[]}
            onPick={(m) => set('muscolo', m === muscle ? undefined : m)}
          />
        </div>
      )}
      <p className={`${MUTED} mt-4`} data-testid="exercise-count">
        {list.length} {list.length === 1 ? 'esercizio' : 'esercizi'}
      </p>
      {list.length === 0 ? (
        <p className="mt-2 text-sm">Nessun esercizio trovato.</p>
      ) : (
        <ul className="mt-2 grid gap-3 sm:grid-cols-2">
          {list.map((e) => {
            const last = e.positions[e.positions.length - 1]
            return (
              <li key={e.id}>
                <Link
                  to={`/esercizi/${e.id}`}
                  data-testid="exercise-card"
                  className={`flex h-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800 ${FOCUS_RING}`}
                >
                  <span className="w-28 shrink-0" aria-hidden="true">
                    {last && <Figure position={last} name={e.name} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{e.name}</span>
                    <span className={`${MUTED} block`}>{e.primary.map((m) => MUSCLE_LABELS[m]).join(', ')}</span>
                    <span className={`${MUTED} block`}>{EQUIPMENT_LABELS[e.equipment]}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

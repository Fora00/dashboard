import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import { BodyMap } from './BodyMap'
import { CHIP, CHIP_OFF, CHIP_ON } from './chips'
import { searchExercises } from './exercises'
import { Figure } from './Figure'
import { canDo, equipmentText, gearSummary, hasEquipment, useGear } from './gear'
import { GearPicker } from './GearPicker'
import { useVotes } from './votes'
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

const FIELD = `min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`

const oneOf = <T extends string>(list: readonly T[], v: string | null): T | undefined => list.find((x) => x === v)

export function Esercizi() {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const group = oneOf<Group>(GROUPS, params.get('gruppo'))
  const muscle = oneOf<Muscle>(MUSCLES, params.get('muscolo'))
  const equipment = oneOf<Equipment>(EQUIPMENT, params.get('attrezzo'))
  const [bodyOpen, setBodyOpen] = useState(muscle !== undefined)
  const [gear, setGear] = useGear()
  const [gearOpen, setGearOpen] = useState(false)
  const found = searchExercises(query, { group, muscle, equipment })
  const [votes] = useVotes()
  // voto=su: only the 👍; voto=giu: the discarded ones, to bring them back (whatever the equipment).
  const view = oneOf(['su', 'giu'] as const, params.get('voto'))
  const discarded = found.filter((e) => votes[e.id] === 'down')
  const kept = found.filter((e) => votes[e.id] !== 'down')
  const doable = kept.filter((e) => canDo(gear, e))
  const list = view === 'giu' ? discarded : view === 'su' ? doable.filter((e) => votes[e.id] === 'up') : doable
  const without = view ? 0 : kept.length - doable.length
  const anyUp = Object.values(votes).includes('up')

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
      <PageHeader emoji="🤸" title="Esercizi" subtitle="A corpo libero, con gli elastici o con il kettlebell." />
      <Link
        to="/esercizi/allenamento"
        className={`${CHIP} ${CHIP_OFF} mb-3 flex w-full items-center justify-between gap-2 py-2`}
      >
        <span>
          <span className="font-semibold">🏋️ Il mio allenamento</span>: proposto per te, con il timer e i carichi
        </span>
        <span aria-hidden="true">→</span>
      </Link>
      <Link
        to="/esercizi/set"
        className={`${CHIP} ${CHIP_OFF} mb-3 flex w-full items-center justify-between gap-2 py-2`}
      >
        <span>
          <span className="font-semibold">📋 Set consigliati</span>: sequenze pronte da 5 a 15 minuti
        </span>
        <span aria-hidden="true">→</span>
      </Link>
      <input
        type="search"
        aria-label="Cerca un esercizio o un muscolo"
        placeholder="Cerca un esercizio o un muscolo…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={`w-full ${FIELD}`}
      />
      <button
        type="button"
        aria-expanded={gearOpen}
        onClick={() => setGearOpen(!gearOpen)}
        className={`${CHIP} mt-3 w-full py-2 text-left ${gearOpen ? CHIP_ON : CHIP_OFF}`}
      >
        <span className="font-semibold">Cosa hai:</span> {gearSummary(gear)}
      </button>
      {gearOpen && <GearPicker gear={gear} onChange={setGear} />}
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
        {EQUIPMENT.filter((e) => hasEquipment(gear, e) || e === equipment).map((e) => (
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
        {(anyUp || view === 'su') && (
          <button
            type="button"
            aria-pressed={view === 'su'}
            onClick={() => set('voto', view === 'su' ? undefined : 'su')}
            className={`${CHIP} ${view === 'su' ? CHIP_ON : CHIP_OFF}`}
          >
            👍 Mi piacciono
          </button>
        )}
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
      {without > 0 && (
        <p className={MUTED}>{without === 1 ? 'Un altro chiede' : `Altri ${without} chiedono`} attrezzi che non hai.</p>
      )}
      {(view === 'giu' || discarded.length > 0) && (
        <button
          type="button"
          onClick={() => set('voto', view === 'giu' ? undefined : 'giu')}
          className={`min-h-10 text-sm underline ${FOCUS_RING}`}
        >
          {view === 'giu' ? '← Torna alla lista' : `👎 Scartati: ${discarded.length}. Mostra`}
        </button>
      )}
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
                    <span className="block text-sm font-semibold">
                      {e.name}
                      {votes[e.id] === 'up' && <span aria-label="Mi piace"> 👍</span>}
                    </span>
                    <span className={`${MUTED} block`}>{e.primary.map((m) => MUSCLE_LABELS[m]).join(', ')}</span>
                    <span className={`${MUTED} block`}>{equipmentText(e)}</span>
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

import { useState } from 'react'
import { SELECT } from '../../../components/field'
import type { WorkoutEffort, WorkoutUnit } from '../../../lib/db'
import { Button } from '../../../components/Button'
import { CHIP, CHIP_OFF, CHIP_ON } from '../chips'
import { exerciseById } from '../exercises'
import type { Gear } from '../gear'
import { MAX_MINUTES, MIN_MINUTES, QUICK_MINUTES } from './build'
import { unitLabel } from './dose'
import { loadChoices, loadText, type Load } from './load'

// Small controls shared by the workout pages.

export const chip = (on: boolean) => `${CHIP} ${on ? CHIP_ON : CHIP_OFF}`
export const NOTICE =
  'rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800/50'

/** − 10 ripetizioni + */
export function AmountStepper({
  amount,
  unit,
  per,
  label,
  onChange,
}: {
  amount: number
  unit: WorkoutUnit
  per: string
  /** What is counted, for screen readers. */
  label: string
  onChange: (amount: number) => void
}) {
  const step = unit === 'seconds' ? 5 : 1
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2">
      <Button
        variant="ghost"
        className="min-w-11 text-lg"
        aria-label={`${label}: ${step} in meno`}
        disabled={amount <= 1}
        onClick={() => onChange(Math.max(1, amount - step))}
      >
        −
      </Button>
      <span aria-live="polite" className="min-w-24 text-center text-sm">
        <span className="text-xl font-semibold tabular-nums">{amount}</span> {unitLabel(unit, amount)} {per}
      </span>
      <Button
        variant="ghost"
        className="min-w-11 text-lg"
        aria-label={`${label}: ${step} in più`}
        onClick={() => onChange(amount + step)}
      >
        +
      </Button>
    </div>
  )
}

/** Weight or band among one's own; nothing for a bodyweight exercise. */
export function LoadSelect({
  id,
  load,
  gear,
  label,
  onChange,
}: {
  id: string
  load: Load
  gear: Gear | null
  label: string
  onChange: (load: Load) => void
}) {
  const e = exerciseById(id)
  const choices = e ? loadChoices(e, gear) : []
  if (choices.length === 0 && !load) return null
  const all = load === '' || choices.includes(load) ? choices : [load, ...choices]
  return (
    <select
      aria-label={label}
      value={load}
      onChange={(ev) => {
        const next = all.find((l) => l === ev.target.value)
        onChange(next ?? '')
      }}
      className={`${SELECT} max-w-52`}
    >
      <option value="">{e?.equipment === 'elastico' ? 'Elastico non detto' : 'Senza peso'}</option>
      {all.map((l) => (
        <option key={l} value={l}>
          {loadText(l)}
        </option>
      ))}
    </select>
  )
}

const EFFORTS: readonly { id: WorkoutEffort; label: string }[] = [
  { id: 'easy', label: 'Facile' },
  { id: 'ok', label: 'Giusto' },
  { id: 'hard', label: 'Troppo duro' },
]
export const effortLabel = (effort: WorkoutEffort): string => EFFORTS.find((e) => e.id === effort)?.label ?? ''

/** How it was; the same again takes it back. */
export function EffortChips({
  name,
  effort,
  onChange,
}: {
  name: string
  effort: WorkoutEffort | null
  onChange: (effort: WorkoutEffort | null) => void
}) {
  return (
    <div role="group" aria-label={`Com’è andata: ${name}`} className="flex flex-wrap gap-2">
      {EFFORTS.map((e) => (
        <button
          key={e.id}
          type="button"
          aria-pressed={effort === e.id}
          onClick={() => onChange(effort === e.id ? null : e.id)}
          className={chip(effort === e.id)}
        >
          {effort === e.id && '✓ '}
          {e.label}
        </button>
      ))}
    </div>
  )
}

/** 10, 15, 20, 30, 45 or any other number of minutes. */
export function MinutesPicker({
  label,
  minutes,
  onChange,
}: {
  label: string
  minutes: number
  onChange: (minutes: number) => void
}) {
  const quick = (QUICK_MINUTES as readonly number[]).includes(minutes)
  const [custom, setCustom] = useState(!quick)
  const [text, setText] = useState(String(minutes))
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {QUICK_MINUTES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={!custom && minutes === m}
            onClick={() => {
              setCustom(false)
              onChange(m)
            }}
            className={chip(!custom && minutes === m)}
          >
            {m} min
          </button>
        ))}
        <button
          type="button"
          aria-pressed={custom}
          onClick={() => {
            setText(String(minutes))
            setCustom(true)
          }}
          className={chip(custom)}
        >
          Altro
        </button>
      </div>
      {custom && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input
            type="number"
            inputMode="numeric"
            min={MIN_MINUTES}
            max={MAX_MINUTES}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              const n = Math.round(Number(e.target.value))
              if (n >= MIN_MINUTES && n <= MAX_MINUTES) onChange(n)
            }}
            onBlur={() => setText(String(minutes))}
            className={`${SELECT} max-w-24`}
          />
          minuti, da {MIN_MINUTES} a {MAX_MINUTES}
        </label>
      )}
    </div>
  )
}

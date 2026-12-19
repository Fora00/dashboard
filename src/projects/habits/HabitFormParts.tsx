import type { ReactNode } from 'react'
import { INPUT } from '../../components/field'
import { MAX_LEVEL_UNIT_LENGTH } from '../../lib/habitCaps'
import type { HabitLevelKind } from './habitLevels'
import type { HabitFormValues } from './habitFormDefaults'

// Small parts shared by the sections of the habit form (HabitForm.tsx).

/** What every section gets: the values, one-field and whole-form setters, and what the Minimo counts. */
export interface SectionProps {
  v: HabitFormValues
  set: <K extends keyof HabitFormValues>(key: K, value: HabitFormValues[K]) => void
  update: (change: (prev: HabitFormValues) => HabitFormValues) => void
  kind: HabitLevelKind
  /** Why the levels don't hold (levelsProblem), to show under the fields that cause it; null when they do. */
  problemNote: ReactNode
}

/** Secondary text under a title or a group. */
export function Hint({ children }: { children: ReactNode }) {
  return <span className="block text-xs text-slate-500 dark:text-slate-400">{children}</span>
}

/** A button that looks like a chip; `pressed` omitted = a plain action. `fit`: fill the row, or a square minimum. */
export function Chip(props: {
  pressed?: boolean
  fit?: 'fill' | 'square' | undefined
  onClick: () => void
  children: ReactNode
}) {
  const fit = props.fit === 'fill' ? 'flex-1 ' : props.fit === 'square' ? 'min-w-11 ' : ''
  const tone = props.pressed
    ? 'border-(color:--accent-ring) bg-(color:--accent)/15'
    : 'border-slate-300 dark:border-slate-700'
  return (
    <button
      type="button"
      aria-pressed={props.pressed}
      onClick={props.onClick}
      className={`min-h-10 rounded-lg border px-3 text-sm ${fit}${tone}`}
    >
      {props.children}
    </button>
  )
}

/** One chip per option, one of them on. `label` names the row for screen readers when no group around it does. */
export function ChipRow<T extends string | number | undefined>(props: {
  options: readonly { value: T; label: string }[]
  value: T | undefined
  onPick: (value: T) => void
  fit?: 'fill' | 'square'
  wrap?: boolean
  label?: string
}) {
  return (
    <div
      className={props.wrap ? 'flex flex-wrap gap-2' : 'flex gap-2'}
      role={props.label ? 'group' : undefined}
      aria-label={props.label}
    >
      {props.options.map((o) => (
        <Chip key={o.label} fit={props.fit} pressed={props.value === o.value} onClick={() => props.onPick(o.value)}>
          {o.label}
        </Chip>
      ))}
    </div>
  )
}

/** A titled group of controls that isn't a single field. */
export function Group({ label, title = label, children }: { label: string; title?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="space-y-1">
      <span className="text-sm font-medium">{title}</span>
      {children}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{label}</span>
      {hint && <Hint>{hint}</Hint>}
      {children}
    </label>
  )
}

/** A level's quantity and unit (HB1): "10" + "pagine", two labeled fields. Blank quantity = no measure. */
export function LevelInputs({
  name,
  value,
  unit,
  onValue,
  onUnit,
}: {
  name: string
  value: string
  unit: string
  onValue: (v: string) => void
  onUnit: (v: string) => void
}) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
      <label className="block space-y-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">{name}: quanto</span>
        <input
          value={value}
          onChange={(e) => onValue(e.target.value)}
          inputMode="decimal"
          placeholder="30"
          aria-label={`${name}: quantità`}
          className={INPUT}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">Unità</span>
        <input
          value={unit}
          onChange={(e) => onUnit(e.target.value)}
          maxLength={MAX_LEVEL_UNIT_LENGTH}
          placeholder="unità (min, pagine…)"
          aria-label={`${name}: unità`}
          className={INPUT}
        />
      </label>
    </div>
  )
}

/** A Minimo picked from fixed choices (app extensions, % over budget, n×). */
export function ChoiceChips(props: {
  label: string
  choices: readonly number[]
  value: number
  text: (n: number) => string
  hint: string
  onPick: (n: number) => void
}) {
  return (
    <Group label={props.label}>
      <ChipRow
        wrap
        fit="square"
        options={props.choices.map((n) => ({ value: n, label: props.text(n) }))}
        value={props.value}
        onPick={props.onPick}
      />
      <Hint>{props.hint}</Hint>
    </Group>
  )
}

/** The Minimo of a multi-tap or weekly habit (HB1c): 1×…(max)×, same look as the Pieno chips above it. */
export function MinimoChips(props: {
  label: string
  max: number
  value: number
  unit: (n: number) => string
  onPick: (n: number) => void
}) {
  const { label, max, value, unit, onPick } = props
  return (
    <ChoiceChips
      label={label}
      choices={Array.from({ length: max }, (_, i) => i + 1)}
      value={value}
      text={(n) => `${n}×`}
      hint={
        value >= 1 && value <= max
          ? `Con ${unit(value)} è 🌱 Minimo; al Pieno è ✅.`
          : 'La versione più piccola che conta ancora.'
      }
      onPick={onPick}
    />
  )
}

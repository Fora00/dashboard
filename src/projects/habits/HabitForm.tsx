import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '../../components/Button'
import { cleanLimits, cleanMoneyLimits } from '../../lib/habitSync'
import { BasicsSection, PresetsSection } from './HabitFormBasics'
import { CheckSection, DirectionSection } from './HabitFormCheck'
import { ChangeNoteSection, CycleSection, VerdictSection } from './HabitFormCycle'
import { formLevelKind, levelsProblem, withLevels, type HabitFormValues } from './habitFormDefaults'
import { FrequencySection, LevelsSection, ToleranceSection } from './HabitFormLevels'
import type { SectionProps } from './HabitFormParts'

interface Props {
  initial: HabitFormValues
  submitLabel: string
  onSubmit: (values: HabitFormValues) => void | Promise<void>
  /** Show the starting-point presets (new habit only). */
  presets?: boolean
  /** Show the verdict row (editing a cycle). */
  verdict?: boolean
  /** Extra button next to submit (e.g. Archive). */
  extra?: ReactNode
  /** Editing a habit (HB-AUTO B2): show "Nota (perché)", saved with the change in its history, then cleared. */
  changeNote?: boolean
}

/**
 * The add and edit form for a habit: the same guided fields in both places. This file holds the state and the
 * order of the sections; each section is in HabitForm*.tsx, the kinds of check in habitChecks.ts.
 */
export function HabitForm({ initial, submitLabel, onSubmit, presets, verdict, extra, changeNote }: Props) {
  const [v, setV] = useState(initial)
  const avoid = v.direction === 'avoid'
  const problem = levelsProblem(v)
  const set: SectionProps['set'] = (key, value) => setV((prev) => ({ ...prev, [key]: value }))
  const section: SectionProps = {
    v,
    set,
    update: setV,
    // What the Minimo counts (HB1c, habitLevels.ts): taps a day, days a week, slips, entries, %, or a quantity.
    // Re-derived on every edit, so a perDay / target / entries change re-validates it (levelsProblem).
    kind: formLevelKind(v),
    problemNote: problem && (
      <p className="text-xs font-medium text-amber-700 dark:text-amber-300" data-testid="levels-problem">
        {problem}
      </p>
    ),
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!v.name.trim() || problem) return
    await onSubmit(withLevels(v))
    // The reason belongs to this change only: the next save starts without one.
    if (changeNote && v.changeNote) set('changeNote', '')
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DirectionSection {...section} />
      <CheckSection {...section} />
      {presets && <PresetsSection {...section} />}
      <BasicsSection {...section} />
      {!avoid && <FrequencySection {...section} />}
      <LevelsSection {...section} />
      {avoid && !v.measure && <ToleranceSection {...section} />}
      <CycleSection {...section} />
      {verdict && <VerdictSection {...section} />}
      {changeNote && <ChangeNoteSection {...section} />}

      <div className="flex gap-2">
        <Button
          type="submit"
          className="flex-1"
          disabled={
            !v.name.trim() ||
            v.engine === undefined ||
            problem !== null ||
            (v.measure === 'app-limits' && cleanLimits(v.measureLimits).length === 0) ||
            (v.measure === 'money' &&
              (cleanMoneyLimits(v.measureMoney).length === 0 ||
                v.measureMoney.some((r) => r.category.trim() !== '' && r.monthly !== null && r.monthly < 1)))
          }
        >
          {submitLabel}
        </Button>
        {extra}
      </div>
    </form>
  )
}

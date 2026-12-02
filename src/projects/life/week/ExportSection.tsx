import { useState } from 'react'
import { recapPeriod } from '../../habits/habitRecapData'
import { useHabitDays } from '../../habits/useHabitDays'
import { useToday } from '../../../lib/useToday'
import { lifeHabitsFor } from './lifeHabits'
import type { EventMark, LifeEntry, LifePlan, MealEntry } from '../../../lib/db'
import { buildExportMarkdown, type LearningWeek } from '../model'
import { categoryLabel } from '../../events/model'
import { markExported } from '../lateEdit'
import { shareOrCopy } from '../../../lib/share'
import { useFlash } from '../../../lib/useFlash'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { CollapsibleSection } from '../../../components/CollapsibleSection'

export function ExportSection({
  plan,
  entries,
  meals,
  eventMarks,
  favouriteCategories,
  learning,
  open,
  onToggle,
  readOnly,
}: {
  plan: LifePlan
  entries: LifeEntry[]
  meals: MealEntry[]
  eventMarks: EventMark[]
  favouriteCategories: string[]
  learning: LearningWeek | null
  open: boolean
  onToggle: () => void
  readOnly: boolean
}) {
  // "Copied ✓" on the button for 2s; when the clipboard is unavailable the
  // text is shown in a textarea instead (fallbackText).
  const [copied, flashCopied] = useFlash(2000)
  const [fallbackText, setFallbackText] = useState<string | null>(null)
  const today = useToday()
  const habitData = useHabitDays(today)
  const habits = () => lifeHabitsFor(habitData, recapPeriod('week', plan.week), today)

  async function doExport() {
    const md = buildExportMarkdown(
      plan,
      entries,
      undefined,
      meals,
      {
        marks: eventMarks,
        favouriteCategories: favouriteCategories.map(categoryLabel),
      },
      learning,
      habits(),
    )
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(md)
        markExported(plan.week)
        setFallbackText(null)
        flashCopied()
        return
      } catch {
        // fall through to the textarea fallback below
      }
    }
    markExported(plan.week)
    setFallbackText(md)
  }

  async function doShare() {
    const md = buildExportMarkdown(
      plan,
      entries,
      undefined,
      meals,
      {
        marks: eventMarks,
        favouriteCategories: favouriteCategories.map(categoryLabel),
      },
      learning,
      habits(),
    )
    try {
      const outcome = await shareOrCopy(md, { title: `Week of ${plan.week}` })
      if (outcome !== 'cancelled') markExported(plan.week)
      if (outcome === 'copied') flashCopied()
    } catch {
      // cancelled or unavailable — nothing to do
    }
  }

  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  return (
    <CollapsibleSection title="Esporta" open={open} onToggle={onToggle} readOnly={readOnly}>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
        Copia un riepilogo della settimana (focus, abitudini, risposte della domenica, check-in, attività, cibo, eventi
        salvati della prossima settimana) da incollare in /settimana sul Mac. Esportare da domenica in poi chiude anche
        le risposte in ritardo di questa settimana su questo dispositivo.
      </p>
      <Card className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void doExport()}>
            {copied && fallbackText === null ? 'Copiato ✓' : '📋 Esporta la settimana'}
          </Button>
          {canShare && (
            <Button variant="ghost" onClick={() => void doShare()}>
              Condividi
            </Button>
          )}
        </div>
        {canShare && (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Condividere manda la settimana, cibo ed eventi salvati compresi, fuori dall'app.
          </p>
        )}
        {fallbackText !== null && (
          <textarea
            readOnly
            aria-label="Testo esportato della settimana"
            value={fallbackText}
            rows={6}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        )}
      </Card>
    </CollapsibleSection>
  )
}

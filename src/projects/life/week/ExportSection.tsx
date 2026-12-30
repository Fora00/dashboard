import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { addDays } from '../../../lib/dates'
import { appLimitsOf } from '../../habits/habitMeasure'
import { screenDaysIn, screenExportLines } from '../model/screenDays'
import { recapPeriod } from '../../habits/habitRecapData'
import { useHabitDays } from '../../habits/useHabitDays'
import { useToday } from '../../../lib/useToday'
import { lifeHabitsFor } from './lifeHabits'
import type { LifeEntry, LifePlan, MealEntry } from '../../../lib/db'
import { buildExportMarkdown, weekExportFileName, type LearningWeek } from '../model'
import { categoryLabel } from '../../events/model'
import type { PlannedEvent } from '../../events/types'
import { markExported } from '../lateEdit'
import { saveTextFile, shareOrCopy } from '../../../lib/share'
import { useFlash } from '../../../lib/useFlash'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { CollapsibleSection } from '../../../components/CollapsibleSection'

/** The week markdown with the measured screen block appended before the raw JSON block (or at the end). */
function withScreen(md: string, screen: string): string {
  if (!screen) return md
  const at = md.lastIndexOf('<details>\n<summary>JSON</summary>')
  return at >= 0 ? `${md.slice(0, at)}${screen}\n${md.slice(at)}` : `${md}\n${screen}`
}

export function ExportSection({
  plan,
  entries,
  meals,
  plannedEvents,
  favouriteCategories,
  learning,
  open,
  onToggle,
  readOnly,
}: {
  plan: LifePlan
  entries: LifeEntry[]
  meals: MealEntry[]
  plannedEvents: PlannedEvent[]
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

  // Measured screen time of the week (life_screen_days) and the app limits, for `## Screen (measured)`.
  const screen = useLiveQuery(async () => {
    const [rows, habits] = await Promise.all([db.lifeScreenDays.toArray(), db.habits.toArray()])
    return screenExportLines(screenDaysIn(rows, plan.week, addDays(plan.week, 6)), appLimitsOf(habits)).join('\n')
  }, [plan.week])
  // The week's own engine history row: the `## Engines` shares come only from it (RV10).
  const engineWeek = useLiveQuery(() => db.lifeEngineWeeks.get(plan.week), [plan.week])
  const buildMd = () => withScreen(buildMd0(), screen ?? '')
  const buildMd0 = () =>
    buildExportMarkdown(
      plan,
      entries,
      undefined,
      meals,
      {
        events: plannedEvents,
        favouriteCategories: favouriteCategories.map(categoryLabel),
      },
      learning,
      habits(),
      engineWeek ?? null,
    )

  async function doExport() {
    const md = buildMd()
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

  // OF3: the week as a file (iPhone: AirDrop / Save to Files; desktop: download),
  // named like ~/life's saved exports so it can be filed with no connection.
  const [saved, flashSaved] = useFlash(2000)
  async function doSaveFile() {
    try {
      const outcome = await saveTextFile(buildMd(), weekExportFileName(plan.week), { title: `Week of ${plan.week}` })
      if (outcome !== 'cancelled') {
        markExported(plan.week)
        flashSaved()
      }
    } catch {
      // nothing to fall back to: the copy button still works
    }
  }

  async function doShare() {
    const md = buildMd()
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
    <CollapsibleSection title="📋 Esporta" summary="per /settimana" open={open} onToggle={onToggle} readOnly={readOnly}>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
        Copia un riepilogo della settimana (focus, abitudini, risposte della domenica, check-in, attività, cibo, eventi
        salvati e «Ci vado» della prossima settimana) da incollare in /settimana sul Mac. Esportare da domenica in poi
        chiude anche le risposte in ritardo di questa settimana su questo dispositivo.
      </p>
      <Card className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void doExport()}>
            {copied && fallbackText === null ? 'Copiato ✓' : '📋 Esporta la settimana'}
          </Button>
          <Button variant="ghost" onClick={() => void doSaveFile()}>
            {saved ? 'Salvato ✓' : '💾 Salva come file'}
          </Button>
          {canShare && (
            <Button variant="ghost" onClick={() => void doShare()}>
              Condividi
            </Button>
          )}
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Senza rete: salva come file e mandalo al Mac con AirDrop (finisce in Download).
        </p>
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

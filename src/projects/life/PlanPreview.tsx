import type { ReactNode } from 'react'
import type { LifePlan } from '../../lib/db'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { WeekImportPreview } from './WeekImportPreview'

// The counts + diff-against-the-stored-plan card shown before a save, shared
// by LifeImport (paste JSON) and LifeEditor (build by hand) — same content,
// same order, so the two entry points feel identical at the point of save.
// The counts + diff themselves are WeekImportPreview, also used by the import
// hub (/import).

interface PlanPreviewProps {
  plan: LifePlan
  /** The currently stored plan for this week, or null (first import). */
  existingPlan: LifePlan | null
  saving: boolean
  saveError: string | null
  onConfirm: () => void
  confirmLabel?: string
  /** Extra buttons next to the confirm button, e.g. "Torna alla modifica". */
  extraActions?: ReactNode
  /** What the JSON carried but the app ignores (validatePlan's warnings, e.g. retired trackers). */
  warnings?: readonly string[]
}

export function PlanPreview({
  plan,
  existingPlan,
  saving,
  saveError,
  onConfirm,
  confirmLabel = 'Salva',
  extraActions,
  warnings = [],
}: PlanPreviewProps) {
  return (
    <Card className="mb-4 space-y-3 text-sm">
      <WeekImportPreview plan={{ plan, existingPlan, warnings }} />

      {saveError && <p className="text-rose-600 dark:text-rose-400">{saveError}</p>}

      <div className="flex flex-wrap gap-2">
        <Button onClick={onConfirm} disabled={saving}>
          {saving ? 'Salvo…' : confirmLabel}
        </Button>
        {extraActions}
      </div>
    </Card>
  )
}

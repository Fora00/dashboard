import { CollapsibleSection } from '../../../components/CollapsibleSection'
import type { PastTracker } from '../model'

/** A past week's retired trackers, read-only (no +1, no energy, no edits). */
export function PastTrackersSection({
  trackers,
  open,
  onToggle,
}: {
  trackers: PastTracker[]
  open: boolean
  onToggle: () => void
}) {
  const hit = trackers.filter((t) => t.target !== null && t.total >= t.target).length
  const withTarget = trackers.filter((t) => t.target !== null).length
  return (
    <CollapsibleSection
      title="🗃 Trackers (archivio)"
      summary={withTarget ? `${hit}/${withTarget} a obiettivo` : `${trackers.length} tracker`}
      open={open}
      onToggle={onToggle}
      readOnly
    >
      <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
        Retired on 1 Dec 2026 (the Habits page replaced them). Kept here as they were, read-only.
      </p>
      <ul className="divide-y divide-slate-200 text-sm dark:divide-slate-800" aria-label="Tracker di questa settimana">
        {trackers.map((t) => (
          <li key={t.id} className="py-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-slate-700 dark:text-slate-200">
                {t.emoji && <span aria-hidden>{t.emoji} </span>}
                {t.label}
              </span>
              <span className="shrink-0 font-medium tabular-nums text-slate-800 dark:text-slate-100">
                {t.target !== null ? `${t.total}/${t.target}` : t.total}
              </span>
            </div>
            {t.why && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Why not: {t.why}</p>}
          </li>
        ))}
      </ul>
    </CollapsibleSection>
  )
}

import { useState } from 'react'
import type { LifePlaybook } from '../../../lib/db'
import { logPlaybook, removeTrackerEntry } from '../../../lib/lifeSync'
import { runSafe } from '../../../lib/runSafe'
import { LIFE_CAPS, type PlaybookSummary } from '../model'
import { useToday } from '../../../lib/useToday'
import { CollapsibleSection } from '../../../components/CollapsibleSection'

// "Playbook of the week": the one practice chosen for the week and a one-tap
// "Used it today" log, repeatable: each tap logs another use (the
// day count stays distinct), "Undo last" removes the latest. The optional note
// is what happened / what changed.

export function PlaybookSection({
  week,
  playbook,
  summary,
  open,
  onToggle,
  readOnly,
  trigger,
}: {
  week: string
  playbook: LifePlaybook
  summary: PlaybookSummary
  open: boolean
  onToggle: () => void
  readOnly: boolean
  trigger: (label: string, undo: () => void | Promise<void>) => void
}) {
  const today = useToday()
  const todays = summary.entries.filter((e) => e.day === today)
  const last = todays[todays.length - 1]
  const [draft, setDraft] = useState('')
  const used = summary.total

  async function logUse() {
    const entry = await logPlaybook(week, { note: draft })
    setDraft('')
    trigger('✓ Playbook', () => removeTrackerEntry(entry.id))
  }

  return (
    <CollapsibleSection
      title="📖 Playbook della settimana"
      summary={`${last ? '✓ oggi' : 'da fare oggi'} · ${used}× · ${playbook.practice}`}
      open={open}
      onToggle={onToggle}
      readOnly={readOnly}
    >
      <p className="text-xs text-slate-500 dark:text-slate-400">{playbook.section}</p>
      <p className="mt-0.5 text-base font-medium">{playbook.practice}</p>
      {playbook.plan && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{playbook.plan}</p>}
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {used === 0
          ? 'Non ancora usato questa settimana'
          : `Usato ${used} volt${used === 1 ? 'a' : 'e'} · ${summary.days.length} giorn${summary.days.length === 1 ? 'o' : 'i'}`}
      </p>
      {summary.entries.some((e) => e.value.note) && (
        <ul className="mt-1 space-y-0.5 text-xs text-slate-500 dark:text-slate-400">
          {summary.entries
            .filter((e) => e.value.note)
            .map((e) => (
              <li key={e.id}>
                {e.day}: {e.value.note}
              </li>
            ))}
        </ul>
      )}
      {!readOnly && (
        <div className="mt-3 space-y-2">
          <input
            type="text"
            value={draft}
            maxLength={LIFE_CAPS.playbookNote}
            placeholder="Nota (facoltativa): cosa è successo, cosa è cambiato"
            aria-label="Nota del playbook"
            onChange={(ev) => setDraft(ev.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void runSafe(logUse, 'Salvataggio non riuscito')()}
              className={`min-h-14 min-w-0 flex-1 rounded-xl border px-4 py-2 text-base font-medium ${
                last
                  ? 'border-emerald-400/60 bg-emerald-400/10'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800/50'
              }`}
            >
              {last ? `✓ Usato ${todays.length}× oggi · tocca per aggiungerne un altro` : 'Usato oggi'}
            </button>
            {last && (
              <button
                type="button"
                onClick={() => void runSafe(() => removeTrackerEntry(last.id), 'Salvataggio non riuscito')()}
                className="min-h-14 rounded-xl border border-slate-200 px-4 text-sm font-medium dark:border-slate-700"
              >
                Annulla l'ultimo
              </button>
            )}
          </div>
        </div>
      )}
    </CollapsibleSection>
  )
}

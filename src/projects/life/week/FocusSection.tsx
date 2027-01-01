import type { LifeFocus } from '../../../lib/db'
import { AddLine } from './AddLine'
import { addFocusLine } from './addFocusLine'
import { CarryFocus } from './CarryFocus'
import { toggleFocus, toggleFocusCancelled } from '../../../lib/lifeSync'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { LIFE_CAPS } from '../model'
import { runSafe } from '../../../lib/runSafe'

export function FocusSection({
  week,
  focus,
  focusDone,
  focusCancelled,
  focusTotal,
  open,
  onToggle,
  readOnly,
  canTick = !readOnly,
  carry = false,
}: {
  week: string
  focus: LifeFocus[]
  focusDone: ReadonlySet<string>
  focusCancelled: ReadonlySet<string>
  focusTotal: number
  open: boolean
  onToggle: () => void
  readOnly: boolean
  /** Lines can be ticked or cancelled. Defaults to !readOnly; true on last week inside its late window (lateEdit.ts). */
  canTick?: boolean
  /** Offer the unfinished lines of the last week with a plan (a week started in the app). */
  carry?: boolean
}) {
  return (
    <CollapsibleSection
      title="⭐ Focus della settimana"
      summary={`${focusDone.size}/${focusTotal}`}
      open={open}
      onToggle={onToggle}
      readOnly={readOnly}
    >
      <ul className="space-y-2">
        {focus.map((f) => {
          const done = focusDone.has(f.id)
          const cancelled = focusCancelled.has(f.id)
          return (
            <li key={f.id} className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canTick || cancelled}
                aria-pressed={done}
                onClick={() => void runSafe(toggleFocus, 'Salvataggio non riuscito')(week, f.id)}
                className={`flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl border px-4 py-2 text-left text-base font-medium transition-colors ${
                  !canTick ? '' : 'active:bg-slate-100 dark:active:bg-slate-800'
                } ${
                  cancelled
                    ? 'border-slate-300/60 bg-transparent opacity-60 dark:border-slate-700'
                    : done
                      ? 'border-emerald-400/60 bg-emerald-400/10'
                      : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-600'
                }`}
              >
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-sm ${
                    cancelled
                      ? 'border-slate-400 text-slate-500 dark:text-slate-400 dark:border-slate-600'
                      : done
                        ? 'border-emerald-400 bg-emerald-400 text-slate-900'
                        : 'border-slate-400 dark:border-slate-500'
                  }`}
                >
                  {cancelled ? '✕' : done && '✓'}
                </span>
                <span
                  className={`min-w-0 flex-1 ${done || cancelled ? 'text-slate-500 dark:text-slate-400 line-through' : ''}`}
                >
                  {f.title}
                </span>
              </button>
              {canTick && (
                <button
                  type="button"
                  aria-label={cancelled ? `Ripristina focus: ${f.title}` : `Annulla focus: ${f.title}`}
                  onClick={() => void runSafe(toggleFocusCancelled, 'Salvataggio non riuscito')(week, f.id)}
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  {cancelled ? '↺' : '✕'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {!readOnly && focus.length < LIFE_CAPS.focus && (
        <div className={focus.length > 0 ? 'mt-2' : ''}>
          <AddLine
            onAdd={(t) => addFocusLine(week, t)}
            placeholder="Aggiungi focus settimanale"
            maxLength={LIFE_CAPS.focusTitle}
          />
        </div>
      )}
      {!readOnly && carry && <CarryFocus week={week} focus={focus} />}
    </CollapsibleSection>
  )
}

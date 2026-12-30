import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeFocus } from '../../../lib/db'
import { addFocus, lastWeekBefore } from '../../../lib/lifeSync'
import { runSafe } from '../../../lib/runSafe'
import { LIFE_CAPS } from '../model'
import { focusToCarry } from '../model/carryFocus'
import { dayLabelIt } from '../timeline/timeline'

/** The unfinished focus of the last week with a plan, one tap each to bring it into `week`. Nothing left or no room: nothing shown. */
export function CarryFocus({ week, focus }: { week: string; focus: readonly LifeFocus[] }) {
  const last = useLiveQuery(async () => {
    const row = await lastWeekBefore(week)
    return row ? { plan: row.plan, entries: await db.lifeEntries.where('week').equals(row.week).toArray() } : null
  }, [week])
  if (!last || focus.length >= LIFE_CAPS.focus) return null
  const open = focusToCarry(last.plan, last.entries, focus)
  if (open.length === 0) return null
  return (
    <div className="mt-3">
      <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">
        Non finiti nella settimana del {dayLabelIt(last.plan.week)}: tocca per riportarli.
      </p>
      <ul className="space-y-2">
        {open.map((f) => (
          <li key={f.id}>
            <button
              type="button"
              aria-label={`Riporta: ${f.title}`}
              onClick={() => void runSafe(addFocus, 'Salvataggio non riuscito')(week, f.title)}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-left text-sm dark:border-slate-600"
            >
              <span aria-hidden="true">+</span>
              <span className="min-w-0 flex-1 break-words">{f.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

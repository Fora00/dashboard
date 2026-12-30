import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { addDays, openYesterday } from '../model'
import { DayFocusRow } from './DayFocusSection'

/**
 * "Ieri · N da segnare", closed until tapped: yesterday's focus lines nobody
 * ticked or cancelled, to close them the day after. The lines stay on
 * yesterday. Hidden when there is nothing to close; never older days.
 */
export function YesterdaySection({ today }: { today: string }) {
  const [open, setOpen] = useState(false)
  // Lines closed here stay visible until the page is left, so a wrong tap can be undone.
  const [touched, setTouched] = useState<string[]>([])
  const data = useLiveQuery(async () => {
    const [yesterday, now] = await Promise.all([
      db.lifeDayFocus.where('day').equals(addDays(today, -1)).sortBy('slot'),
      db.lifeDayFocus.where('day').equals(today).toArray(),
    ])
    return { yesterday, pending: openYesterday(yesterday, now) }
  }, [today])

  if (!data) return null
  const left = data.pending.length
  const shown = data.yesterday.filter((r) => touched.includes(r.id) || data.pending.some((p) => p.id === r.id))
  if (shown.length === 0) return null

  return (
    <section className="mb-4 rounded-xl border border-slate-200 dark:border-slate-800" aria-label="Ieri">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-sm font-medium text-slate-600 dark:text-slate-300"
      >
        <span>Ieri · {left > 0 ? `${left} da segnare` : 'tutto segnato'}</span>
        <span aria-hidden="true">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <ul className="space-y-2 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
          {shown.map((r) => (
            <DayFocusRow
              key={`${r.id}:${r.updatedAt}`}
              item={r}
              onTouch={() => setTouched((ids) => (ids.includes(r.id) ? ids : [...ids, r.id]))}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

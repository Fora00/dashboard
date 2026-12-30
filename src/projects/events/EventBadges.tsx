import type { EventItem } from './types'
import { endingInDays } from './filters'
import { cleanFormats, formatLabel } from './format'
import { isManual } from './custom'
import { cadenceLabel, categoryLabel, categoryOf, isNew, isSpot } from './model'
import { subcategoryLabel } from './subcategories'

const BADGE = 'rounded-full px-2.5 py-1 text-xs font-medium'

/**
 * Hidden · cancelled · no longer listed · new since the last visit · ending soon · date to confirm · cadence · added by you · spot · category ·
 * subcategory · formats. `compact` (the list card) keeps only the first one that applies.
 */
export function EventBadges({
  event: e,
  hidden,
  now,
  since = null,
  compact = false,
}: {
  event: EventItem
  hidden: boolean
  now: number
  since?: number | null
  compact?: boolean
}) {
  const left = endingInDays(e, now)
  const sub = subcategoryLabel(categoryOf(e), e.subcategory)
  const cadence = cadenceLabel(e)
  const all: { text: string; cls: string }[] = []
  const add = (text: string, cls: string) => all.push({ text, cls })
  if (hidden) add('Nascosto', 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200')
  if (e.cancelled) add('Annullato', 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200')
  if (e.unlisted)
    add('Non più in elenco: controlla', 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200')
  if (isNew(e, since)) add('Nuovo', 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200')
  if (left !== null)
    add(
      `⏳ ${left === 0 ? 'Ultimo giorno' : left === 1 ? 'Finisce domani' : `In scadenza · ${left} giorni`}`,
      'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
    )
  if (e.datesTentative) add('Date da confermare', 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200')
  if (cadence)
    add(
      `🔁 ${cadence}${e.meetings ? ` · ${e.meetings} incontri` : ''}`,
      'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200',
    )
  if (isManual(e)) add('Aggiunto da te', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200')
  if (isSpot(e)) add('Spot', 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200')
  add(categoryLabel(categoryOf(e)), 'bg-(color:--accent-soft) text-slate-800 dark:text-slate-100')
  if (sub) add(sub, 'bg-(color:--accent-soft) text-slate-600 dark:text-slate-300')
  for (const id of cleanFormats(e.tags))
    add(formatLabel(id), 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200')
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {(compact ? all.slice(0, 1) : all).map((b) => (
        <span key={b.text} className={`${BADGE} ${b.cls} ${compact ? 'max-w-full truncate' : ''}`}>
          {b.text}
        </span>
      ))}
    </div>
  )
}

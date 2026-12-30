import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db, type LifeEntry, type LifeWeek } from '../../../lib/db'
import { useToday } from '../../../lib/useToday'
import { dataLabel } from '../../money/dataDate'
import { FOCUS_RING } from '../../../components/focus'
import {
  ATTENTION_COLOR,
  ATTENTION_SHORT,
  attentionLabel,
  attentionSegments,
  dayKey,
  monthOf,
  summarizeWeek,
  weekAttention,
} from '../model'
import { useHabitWeekRows } from './useHabitWeekRows'
import { useMonthLead } from './useMonthLead'
import { weekGlance } from './weekGlanceData'

// Segment widths (% of the bar, about 330px on a phone) from which the engine's name, and its share too, fit inside;
// a narrower one is named under the bar.
const NAME_FITS = 15
const SHARE_FITS = 25

/**
 * "La settimana" at a glance, a compact card on top of the Settimana tab (LF2): weekly focus
 * done/planned, habit days done/expected, the engines bar (the week's
 * own engine history row, attentionView.ts) and the plan's lens.
 * Tapping it opens the Timeline. Dexie only.
 */
export function WeekGlance({
  week,
  row,
  entries,
}: {
  week: string
  row: LifeWeek | null
  entries: readonly LifeEntry[]
}) {
  const habitRows = useHabitWeekRows([week])?.get(week)
  const today = useToday()
  const engines = useLiveQuery(
    async () => ({ row: await db.lifeEngineWeeks.get(week), any: (await db.lifeEngineWeeks.count()) > 0 }),
    [week],
  )
  const history = engines?.row
  // The engine shares come from the Mac: how far they go, or that this week has none yet.
  const engineDate = history
    ? dayKey(new Date(history.updatedAt)) < today && dataLabel(dayKey(new Date(history.updatedAt)), today)
    : engines?.any && 'non ancora misurati questa settimana'
  const lead = useMonthLead(monthOf(week)) ?? null
  const glance = useMemo(() => {
    const s = row ? summarizeWeek(row.plan, entries) : null
    return weekGlance(s ? { done: s.focusDone.size, total: s.focusTotal } : null, habitRows ?? [])
  }, [row, entries, habitRows])
  const segments = attentionSegments(row, history ?? null)
  const lens = weekAttention(row, history ?? null).lens

  const small = segments.filter((s) => s.width < NAME_FITS)

  const focus = glance.focus ? `${glance.focus.done}/${glance.focus.total}` : '—'
  const habits = glance.habits ? `${glance.habits.done}/${glance.habits.expected}` : '—'
  const bar = segments.length ? segments.map((s) => `${attentionLabel(s.key)} ${s.share}%`).join(', ') : 'nessun dato'

  return (
    <Link
      to="/life/timeline"
      data-testid="week-glance"
      aria-label={`La settimana: focus ${focus}; abitudini ${habits}; engine ${bar}${engineDate ? `, ${engineDate}` : ''}${lens ? `; lente ${attentionLabel(lens)}` : ''}. Apri la Timeline`}
      className={`mb-4 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-xs transition-colors hover:border-slate-400 active:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-600 dark:active:bg-slate-800 ${FOCUS_RING}`}
    >
      <span className="flex items-center gap-3">
        <span className="shrink-0 font-medium text-slate-700 dark:text-slate-200">Settimana</span>
        <span aria-hidden className="shrink-0 tabular-nums text-slate-700 dark:text-slate-200">
          ⭐ {focus}
        </span>
        <span aria-hidden className="shrink-0 tabular-nums text-slate-700 dark:text-slate-200">
          ✅ {habits}
        </span>
        {lens && (
          <span aria-hidden className="shrink-0 text-slate-600 dark:text-slate-300">
            🔍 {ATTENTION_SHORT[lens]}
          </span>
        )}
        <span aria-hidden className="ml-auto shrink-0 text-slate-400">
          →
        </span>
      </span>
      {segments.length > 0 && (
        <span
          aria-hidden
          className="mt-2 flex h-6 overflow-hidden rounded bg-slate-200 dark:bg-slate-700"
          data-testid="week-glance-bar"
        >
          {segments.map((s) => (
            <span
              key={s.key}
              style={{ width: `${s.width}%` }}
              title={`${attentionLabel(s.key)} ${s.share}%`}
              className={`flex items-center justify-center overflow-hidden text-[11px] font-semibold whitespace-nowrap text-slate-950 ${ATTENTION_COLOR[s.key]} ${lead === s.key ? 'ring-2 ring-inset ring-slate-900 dark:ring-white' : ''}`}
            >
              {s.width >= NAME_FITS && ATTENTION_SHORT[s.key]}
              {s.width >= SHARE_FITS && ` ${s.share}%`}
            </span>
          ))}
        </span>
      )}
      {engineDate && (
        <span aria-hidden className="mt-1.5 block text-[11px] text-slate-500 dark:text-slate-400">
          Engine: {engineDate}
        </span>
      )}
      {small.length > 0 && (
        <span
          aria-hidden
          className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300"
        >
          {small.map((s) => (
            <span key={s.key} className="flex items-center gap-1">
              <span className={`inline-block size-2.5 rounded-sm ${ATTENTION_COLOR[s.key]}`} />
              {ATTENTION_SHORT[s.key]} {s.share}%
            </span>
          ))}
        </span>
      )}
    </Link>
  )
}

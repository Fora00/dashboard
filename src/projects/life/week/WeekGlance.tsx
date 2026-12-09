import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEntry, type LifeWeek } from '../../../lib/db'
import { FOCUS_RING } from '../../../components/focus'
import {
  ATTENTION_COLOR,
  ATTENTION_SHORT,
  attentionLabel,
  attentionSegments,
  monthOf,
  summarizeWeek,
  weekAttention,
} from '../model'
import { useHabitWeekRows } from './useHabitWeekRows'
import { useMonthLead } from './useMonthLead'
import { weekGlance } from './weekGlanceData'

/**
 * "La settimana" at a glance, one compact line under Oggi (LF2): weekly focus
 * done/planned, habit days done/expected, the engines bar (the plan's
 * `engines`, else the engine history row, attentionView.ts) and the lens.
 * Tapping it scrolls to the week body (`targetId`). Dexie only.
 */
export function WeekGlance({
  week,
  row,
  entries,
  targetId,
}: {
  week: string
  row: LifeWeek | null
  entries: readonly LifeEntry[]
  targetId: string
}) {
  const habitRows = useHabitWeekRows([week])?.get(week)
  const history = useLiveQuery(() => db.lifeEngineWeeks.get(week), [week])
  const lead = useMonthLead(monthOf(week)) ?? null
  const glance = useMemo(() => {
    const s = row ? summarizeWeek(row.plan, entries) : null
    return weekGlance(s ? { done: s.focusDone.size, total: s.focusTotal } : null, habitRows ?? [])
  }, [row, entries, habitRows])
  const segments = attentionSegments(row, history ?? null)
  const lens = weekAttention(row, history ?? null)?.engines.lens ?? null

  const focus = glance.focus ? `${glance.focus.done}/${glance.focus.total}` : '—'
  const habits = glance.habits ? `${glance.habits.done}/${glance.habits.expected}` : '—'
  const bar = segments.length ? segments.map((s) => `${attentionLabel(s.key)} ${s.share}%`).join(', ') : 'nessun dato'

  function show() {
    const el = document.getElementById(targetId)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
  }

  return (
    <button
      type="button"
      onClick={show}
      data-testid="week-glance"
      aria-label={`La settimana: focus ${focus}; abitudini ${habits}; engine ${bar}${lens ? `; lente ${attentionLabel(lens)}` : ''}. Vai alla settimana`}
      className={`mb-4 flex min-h-11 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-left text-xs transition-colors hover:border-slate-400 active:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-600 dark:active:bg-slate-800 ${FOCUS_RING}`}
    >
      <span className="shrink-0 font-medium text-slate-700 dark:text-slate-200">Settimana</span>
      <span aria-hidden className="shrink-0 tabular-nums text-slate-700 dark:text-slate-200">
        ⭐ {focus}
      </span>
      <span aria-hidden className="shrink-0 tabular-nums text-slate-700 dark:text-slate-200">
        ✅ {habits}
      </span>
      <span
        aria-hidden
        className="flex h-3 min-w-8 flex-1 overflow-hidden rounded bg-slate-200 dark:bg-slate-700"
        data-testid="week-glance-bar"
      >
        {segments.map((s) => (
          <span
            key={s.key}
            style={{ width: `${s.width}%` }}
            title={`${attentionLabel(s.key)} ${s.share}%`}
            className={`${ATTENTION_COLOR[s.key]} ${lead === s.key ? 'ring-2 ring-inset ring-slate-900 dark:ring-white' : ''}`}
          />
        ))}
      </span>
      {lens && (
        <span aria-hidden className="hidden shrink-0 text-slate-600 sm:inline dark:text-slate-300">
          🔍 {ATTENTION_SHORT[lens]}
        </span>
      )}
      <span aria-hidden className="shrink-0 text-slate-400">
        ↓
      </span>
    </button>
  )
}

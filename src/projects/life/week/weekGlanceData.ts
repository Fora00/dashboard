import type { HabitWeekRow } from './liveHabitRatios'

// The Life page's "week at a glance" line (LF2): focus done / planned and
// habits done / expected this week. Pure: no React, no Dexie.

export interface WeekGlance {
  /** Weekly focus done / planned (cancelled left out); null without a plan or with no focus. */
  focus: { done: number; total: number } | null
  /** Habit days done / asked for this week, "do" habits only (a "don't" habit
   *  has no count to reach); a habit past its target counts as what the week asked.
   *  Null with no "do" habit. */
  habits: { done: number; expected: number } | null
}

export function weekGlance(focus: { done: number; total: number } | null, habits: readonly HabitWeekRow[]): WeekGlance {
  const doing = habits.filter((h) => !h.avoid && h.expected > 0)
  return {
    focus: focus && focus.total > 0 ? focus : null,
    habits:
      doing.length === 0
        ? null
        : {
            done: doing.reduce((a, h) => a + Math.min(h.done, h.expected), 0),
            expected: doing.reduce((a, h) => a + h.expected, 0),
          },
  }
}

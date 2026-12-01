import type { LifeEntry, LifePlan } from '../../../lib/db'

// Trackers are retired (2026-12-01). A past week's stored plan may still carry
// them: this reads their totals for the read-only archive on that week's page.
// Never used for the live week, the exports or the recaps. Pure.

export interface PastTracker {
  id: string
  emoji: string
  label: string
  total: number
  target: number | null
  /** The Spock "why not?" reason given that week, when there is one. */
  why: string | null
}

/** One row per tracker of the week's plan, with its +1s of that week. */
export function pastTrackers(plan: LifePlan, entries: readonly LifeEntry[]): PastTracker[] {
  const mine = entries.filter((e) => e.week === plan.week)
  return plan.trackers.map((t) => {
    const why = mine.find((e) => e.kind === 'why' && e.ref === t.id)
    const reason = why?.kind === 'why' ? why.value.reason.trim() : ''
    return {
      id: t.id,
      emoji: t.emoji,
      label: t.label,
      total: mine.filter((e) => e.kind === 'tracker' && e.ref === t.id).length,
      target: t.target,
      why: reason || null,
    }
  })
}

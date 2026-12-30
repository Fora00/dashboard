import type { LifeEntry, LifeFocus, LifePlan } from '../../../lib/db'

const norm = (s: string) => s.trim().toLowerCase()

/**
 * The focus lines of an earlier plan still worth offering to a new week:
 * neither ticked nor cancelled there, and not already in the new week. Pure.
 */
export function focusToCarry(
  plan: Pick<LifePlan, 'week' | 'focus'>,
  entries: readonly LifeEntry[],
  into: readonly Pick<LifeFocus, 'title'>[],
): LifeFocus[] {
  const closed = new Set(
    entries
      .filter((e) => e.kind === 'focus' && e.week === plan.week && (e.value.done || e.value.cancelled))
      .map((e) => e.ref),
  )
  const there = new Set(into.map((f) => norm(f.title)))
  return plan.focus.filter((f) => !closed.has(f.id) && !there.has(norm(f.title)))
}

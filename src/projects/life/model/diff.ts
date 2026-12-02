import type { LifeCheckin, LifeFocus, LifePlan, LifeQuestion, LifeRecapItem, LifeTask } from '../../../lib/db'
import { withCheckinIds } from './checkinIds.ts'

// --- Import preview diff -------------------------------------------------------

export interface ListDiff<T> {
  added: T[]
  removed: T[]
  /** Same id, different content: [old, new]. */
  changed: [T, T][]
}

export interface PlanDiff {
  /** True when there is no previous plan for this week. */
  firstImport: boolean
  focus: ListDiff<LifeFocus>
  tasks: ListDiff<LifeTask>
  sundayCheck: ListDiff<LifeQuestion>
  recap: ListDiff<LifeRecapItem>
  /** The week's playbook practice: added, removed, or changed. */
  playbook: 'added' | 'removed' | 'changed' | null
  /** The week's engine attention / lens: added, removed, or changed. */
  engines: 'added' | 'removed' | 'changed' | null
  rules: { added: string[]; removed: string[] }
  checkins: { added: LifeCheckin[]; removed: LifeCheckin[] }
  /** Human lines for the preview, e.g. "1 focus item removed", "2 tasks added". */
  summary: string[]
  /** True when the new plan is identical to the old one. */
  unchanged: boolean
}

function diffById<T extends { id: string }>(oldList: readonly T[], newList: readonly T[]): ListDiff<T> {
  const oldById = new Map(oldList.map((x) => [x.id, x]))
  const newIds = new Set(newList.map((x) => x.id))
  const added: T[] = []
  const changed: [T, T][] = []
  for (const n of newList) {
    const o = oldById.get(n.id)
    if (!o) added.push(n)
    else if (JSON.stringify(o) !== JSON.stringify(n)) changed.push([o, n])
  }
  return { added, removed: oldList.filter((o) => !newIds.has(o.id)), changed }
}

function diffBy<T>(oldList: readonly T[], newList: readonly T[], key: (x: T) => string) {
  const oldKeys = new Set(oldList.map(key))
  const newKeys = new Set(newList.map(key))
  return {
    added: newList.filter((x) => !oldKeys.has(key(x))),
    removed: oldList.filter((x) => !newKeys.has(key(x))),
  }
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

/** What re-importing `next` over `prev` changes (prev null = first import). */
export function diffPlans(prev: LifePlan | null, next: LifePlan): PlanDiff {
  const empty: LifePlan = {
    ...next,
    focus: [],
    rules: [],
    tasks: [],
    trackers: [],
    sundayCheck: [],
    checkins: [],
  }
  // A plan stored before check-in ids existed gets the same derived ids the
  // new one got, so an identical re-import still reads as "unchanged".
  // Trackers are retired (2026-12-01): a stored plan's trackers and question
  // links are dropped before comparing, so they never read as "removed".
  const old = prev ? withoutTrackers(withCheckinIds(prev)) : empty
  const d = {
    focus: diffById(old.focus, next.focus),
    tasks: diffById(old.tasks, next.tasks),
    sundayCheck: diffById(old.sundayCheck, next.sundayCheck),
    recap: diffById(old.recap ?? [], next.recap ?? []),
    rules: diffBy(old.rules, next.rules, (r) => r),
    checkins: diffBy(old.checkins, next.checkins, (c) => `${c.date} ${c.label}`),
  }
  const summary: string[] = []
  const sections: [keyof typeof d, string, string][] = [
    ['focus', 'focus item', 'focus items'],
    ['tasks', 'task', 'tasks'],
    ['sundayCheck', 'Sunday question', 'Sunday questions'],
    ['rules', 'rule', 'rules'],
    ['checkins', 'check-in', 'check-ins'],
    ['recap', 'recap line', 'recap lines'],
  ]
  for (const [key, one, many] of sections) {
    const s = d[key]
    if (s.added.length) summary.push(`${plural(s.added.length, one, many)} added`)
    if (s.removed.length) summary.push(`${plural(s.removed.length, one, many)} removed`)
    if ('changed' in s && s.changed.length) summary.push(`${plural(s.changed.length, one, many)} changed`)
  }
  const oldPb = JSON.stringify(old.playbook ?? null)
  const newPb = JSON.stringify(next.playbook ?? null)
  const playbook = oldPb === newPb ? null : !old.playbook ? 'added' : !next.playbook ? 'removed' : 'changed'
  if (playbook) summary.push(`playbook practice ${playbook}`)
  const engines = changeOf(old.engines, next.engines)
  if (engines) summary.push(`engines ${engines}`)
  const unchanged = prev !== null && JSON.stringify(old) === JSON.stringify(next)
  // Same items, different order: still worth saying before the owner saves.
  if (!unchanged && summary.length === 0) summary.push('order changed')
  return {
    firstImport: prev === null,
    ...d,
    playbook,
    engines,
    summary: unchanged ? [] : summary,
    unchanged,
  }
}

/** How an optional plan field moved: null when equal. */
function changeOf(oldV: unknown, newV: unknown): 'added' | 'removed' | 'changed' | null {
  if (JSON.stringify(oldV ?? null) === JSON.stringify(newV ?? null)) return null
  return oldV == null ? 'added' : newV == null ? 'removed' : 'changed'
}

/** The plan as the app reads it today: no trackers, no question linked to one. */
function withoutTrackers(plan: LifePlan): LifePlan {
  return {
    ...plan,
    trackers: [],
    sundayCheck: plan.sundayCheck.map(({ tracker: _tracker, ...q }) => q),
  }
}

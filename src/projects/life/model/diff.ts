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
  /** Human lines for the preview, e.g. "Rimossi: 1 focus", "Aggiunti: 2 task". */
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
    ['focus', 'focus', 'focus'],
    ['tasks', 'task', 'task'],
    ['sundayCheck', 'domanda della domenica', 'domande della domenica'],
    ['rules', 'regola', 'regole'],
    ['checkins', 'check-in', 'check-in'],
    ['recap', 'riga di recap', 'righe di recap'],
  ]
  for (const [key, one, many] of sections) {
    const s = d[key]
    if (s.added.length) summary.push(`Aggiunti: ${plural(s.added.length, one, many)}`)
    if (s.removed.length) summary.push(`Rimossi: ${plural(s.removed.length, one, many)}`)
    if ('changed' in s && s.changed.length) summary.push(`Cambiati: ${plural(s.changed.length, one, many)}`)
  }
  const oldPb = JSON.stringify(old.playbook ?? null)
  const newPb = JSON.stringify(next.playbook ?? null)
  const playbook = oldPb === newPb ? null : !old.playbook ? 'added' : !next.playbook ? 'removed' : 'changed'
  if (playbook)
    summary.push(`Pratica del playbook: ${{ added: 'aggiunta', removed: 'rimossa', changed: 'cambiata' }[playbook]}`)
  const engines = changeOf(old.engines, next.engines)
  if (engines) summary.push(`Engine: ${{ added: 'aggiunti', removed: 'rimossi', changed: 'cambiati' }[engines]}`)
  const unchanged = prev !== null && JSON.stringify(old) === JSON.stringify(next)
  // Same items, different order: still worth saying before the owner saves.
  if (!unchanged && summary.length === 0) summary.push('Ordine cambiato')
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

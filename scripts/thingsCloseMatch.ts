// Pure part of `npm run sync:close` (scripts/things-close.ts): pairs the Oggi
// lines ticked done / cancelled on the dashboard with the open Things to-dos
// of the same title. Never guesses: no match or several matches are reported
// and left alone. Unit-tested in thingsCloseMatch.test.ts.
import { cleanTitle } from './syncThings.ts'
import type { TodosFile } from './todosFile.ts'

export interface FocusRow {
  day: string
  title: string
  done: boolean
  cancelled: boolean
}

export interface OpenTodo {
  id: string
  name: string
  /**
   * Planned for today or a past day. When a title hits several open to-dos,
   * the single active one is the one that was in Oggi.
   */
  active?: boolean
}

export type CloseAction = 'complete' | 'cancel'

export type ClosePlan =
  | { kind: 'close'; action: CloseAction; title: string; todo: OpenTodo }
  | { kind: 'missing'; action: CloseAction; title: string }
  | { kind: 'ambiguous'; action: CloseAction; title: string; count: number }

/** How a title is compared: cleaned like the sync does, case-insensitive. */
export function key(title: string): string {
  return cleanTitle(title).toLowerCase()
}

/**
 * The open to-dos of the file, by compared title. The models of repeating
 * to-dos are not in the file, so only real to-dos can ever be closed.
 */
export function openTodos(d: TodosFile, today: string): Map<string, OpenTodo[]> {
  const map = new Map<string, OpenTodo[]>()
  for (const t of d.todos) {
    if (t.state !== 'open') continue
    const k = key(t.title)
    const todo = { id: t.id, name: t.title, active: t.planned !== null && t.planned <= today }
    map.set(k, [...(map.get(k) ?? []), todo])
  }
  return map
}

/**
 * One entry per distinct title (latest day wins, and an open line there
 * means the to-do was carried over: left alone; cancelled beats done on the
 * same day). `open` holds the open to-dos by compared title (openTodos). Several
 * hits with exactly one active close the active one.
 */
export function planClose(rows: FocusRow[], open: Map<string, OpenTodo[]>): ClosePlan[] {
  const latest = new Map<string, FocusRow>()
  for (const r of [...rows].sort((a, b) => a.day.localeCompare(b.day))) {
    const k = key(r.title)
    if (!k) continue
    const prev = latest.get(k)
    if (prev && prev.day === r.day && prev.cancelled && !r.cancelled) continue
    latest.set(k, r)
  }
  const plans: ClosePlan[] = []
  for (const [k, r] of latest) {
    if (!r.done && !r.cancelled) continue // still open on its latest day: leave it
    const action: CloseAction = r.cancelled ? 'cancel' : 'complete'
    const title = cleanTitle(r.title)
    const all = open.get(k) ?? []
    const activeOnes = all.filter((t) => t.active)
    const hits = all.length > 1 && activeOnes.length === 1 ? activeOnes : all
    const [only] = hits
    if (hits.length === 1 && only) plans.push({ kind: 'close', action, title, todo: only })
    else if (hits.length === 0) plans.push({ kind: 'missing', action, title })
    else plans.push({ kind: 'ambiguous', action, title, count: hits.length })
  }
  return plans
}

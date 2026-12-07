// Pure part of `npm run things:close` (scripts/things-close.ts): pairs the Oggi
// lines ticked done / cancelled on the dashboard with the open Things to-dos
// of the same title. Never guesses: no match or several matches are reported
// and left alone. Unit-tested in thingsCloseMatch.test.ts.
import { cleanTitle } from './syncThings.ts'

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
   * Has an activation date that has come (Today / past). A repeating to-do's
   * template has none, so when a title hits several open to-dos the single
   * active one is the instance to close; the template is never touched.
   */
  active?: boolean
  /**
   * A repeating to-do's template (no activation date, listed in Upcoming).
   * Never closed: Things ignores it anyway, and the instance is the real one.
   */
  template?: boolean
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
 * One entry per distinct title (latest day wins, and an open line there
 * means the to-do was carried over: left alone; cancelled beats done on the
 * same day). `candidates` maps each title to the open to-dos whose name
 * contains it; only the ones whose cleaned name equals it count. A to-do is
 * closed once even if two titles point at it. Several hits with exactly one
 * active (a repeating to-do: template + instance) close the active one;
 * a template alone is never a match.
 */
export function planClose(rows: FocusRow[], candidates: Map<string, OpenTodo[]>): ClosePlan[] {
  const latest = new Map<string, FocusRow>()
  for (const r of [...rows].sort((a, b) => a.day.localeCompare(b.day))) {
    const k = key(r.title)
    if (!k) continue
    const prev = latest.get(k)
    if (prev && prev.day === r.day && prev.cancelled && !r.cancelled) continue
    latest.set(k, r)
  }
  const used = new Set<string>()
  const plans: ClosePlan[] = []
  for (const [k, r] of latest) {
    if (!r.done && !r.cancelled) continue // still open on its latest day: leave it
    const action: CloseAction = r.cancelled ? 'cancel' : 'complete'
    const title = cleanTitle(r.title)
    const all = (candidates.get(r.title) ?? []).filter((t) => key(t.name) === k && !used.has(t.id) && !t.template)
    const activeOnes = all.filter((t) => t.active)
    const hits = all.length > 1 && activeOnes.length === 1 ? activeOnes : all
    const [only] = hits
    if (hits.length === 1 && only) {
      used.add(only.id)
      plans.push({ kind: 'close', action, title, todo: only })
    } else if (hits.length === 0) plans.push({ kind: 'missing', action, title })
    else plans.push({ kind: 'ambiguous', action, title, count: hits.length })
  }
  return plans
}

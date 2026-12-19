import { FOCUS_RING } from '../../components/focus'
import type { SpendNode } from './moneyGroups'

// Colours and shared classes of the month and year views.

// Categorical slots (dataviz reference palette), light and dark steps; Need = slot 1, Want = slot 2.
export const PALETTE =
  '[--s1:#257de0] [--s2:#f47230] [--s3:#00b894] [--s4:#f2a600] [--s5:#ee7fac] [--s6:#008a17] [--s7:#6a4ce2] [--s8:#ec4647] [--sx:#94a3b8] ' +
  'dark:[--s1:#338ced] dark:[--s2:#e76624] dark:[--s3:#00a888] dark:[--s4:#d28e05] dark:[--s5:#e24d8b] dark:[--s6:#0aac23] dark:[--s7:#9887ef] dark:[--s8:#eb6263] dark:[--sx:#64748b]'

const SLOTS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)']

const UBER_COLOR: Record<string, string> = {
  need: 'var(--s1)',
  want: 'var(--s2)',
  none: 'var(--sx)',
}

export interface Slice {
  node: SpendNode
  color: string
}

/** Colors follow the entity: uber colors are fixed; below, slots go by name order (never by size). */
export function colorize(nodes: readonly SpendNode[], level: number): Slice[] {
  if (level === 0)
    return nodes.map((n) => ({
      node: n,
      color: UBER_COLOR[n.id] ?? 'var(--sx)',
    }))
  const named = nodes
    .filter((n) => n.id !== '__altro__')
    .map((n) => n.label)
    .sort((a, b) => a.localeCompare(b))
  return nodes.map((n) => ({
    node: n,
    color: n.id === '__altro__' ? 'var(--sx)' : SLOTS[named.indexOf(n.label) % SLOTS.length]!,
  }))
}

export const ROW = `flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left ${FOCUS_RING}`

// Pure helpers behind <ListPage>: the done split, grouping, tag/people
// filtering and the random pick. No React, no Dexie — unit-tested in
// listPageLogic.test.ts.

export interface ListSection<T> {
  /** Group key ('' when the page has no groups). */
  key: string
  /** Heading shown above the section ('' = no heading). */
  title: string
  rows: T[]
}

export interface SplitOptions<T> {
  /** Present when the page has a done state. */
  isDone?: ((row: T) => boolean) | undefined
  /** Present when the page groups its open rows. */
  groupBy?: ((row: T) => string) | undefined
  /** Heading for a group key (defaults to the key itself). */
  groupLabel?: ((key: string) => string) | undefined
  /** Order of the groups (defaults to first appearance in `rows`). */
  groupOrder?: ((a: string, b: string) => number) | undefined
  /** Heading of the single open section when there are no groups (e.g. "Open"). */
  openTitle?: string
}

export interface SplitResult<T> {
  /** The open rows, one section per group (or one untitled/`openTitle` section). Empty sections are dropped. */
  open: ListSection<T>[]
  openCount: number
  /** Done rows, in the order of `rows` (always flat). Empty without `isDone`. */
  done: T[]
}

/**
 * Splits rows into open sections (grouped when `groupBy` is set) and a flat
 * done list. The order inside every section is the order of `rows` (the
 * page's query order), so a stable sort upstream is preserved.
 */
export function splitRows<T>(rows: readonly T[], opts: SplitOptions<T> = {}): SplitResult<T> {
  const { isDone, groupBy, groupLabel, groupOrder, openTitle = '' } = opts
  const open: T[] = []
  const done: T[] = []
  for (const row of rows) (isDone?.(row) ? done : open).push(row)

  if (!groupBy) {
    return {
      open: open.length > 0 ? [{ key: '', title: openTitle, rows: open }] : [],
      openCount: open.length,
      done,
    }
  }

  const groups = new Map<string, T[]>()
  for (const row of open) {
    const key = groupBy(row)
    const list = groups.get(key)
    if (list) list.push(row)
    else groups.set(key, [row])
  }
  const keys = [...groups.keys()]
  if (groupOrder) keys.sort(groupOrder)
  return {
    open: keys.map((key) => ({ key, title: groupLabel ? groupLabel(key) : key, rows: groups.get(key) ?? [] })),
    openCount: open.length,
    done,
  }
}

/** Every distinct value across rows with its use count, most-used first then alphabetical. */
export function countValues<T>(rows: readonly T[], values: (row: T) => readonly string[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const row of rows) for (const v of values(row)) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

export interface FilterOptions<T> {
  tags?: ((row: T) => readonly string[]) | undefined
  selectedTags?: readonly string[]
  people?: ((row: T) => readonly string[]) | undefined
  selectedPeople?: readonly string[]
  /** The page's yes/no flag (e.g. "Comprato"). */
  flag?: ((row: T) => boolean) | undefined
  /** true = only flagged rows, false = only unflagged rows, null/undefined = no flag filter. */
  flagFilter?: boolean | null
}

/** AND semantics, as on Links and Trips: a row shows only if it carries EVERY selected tag and person
 *  (and matches the flag filter, when set). */
export function filterRows<T>(rows: readonly T[], opts: FilterOptions<T>): T[] {
  const { tags, selectedTags = [], people, selectedPeople = [], flag, flagFilter = null } = opts
  return rows.filter((row) => {
    if (flag && flagFilter !== null && flag(row) !== flagFilter) return false
    if (tags && selectedTags.length > 0) {
      const has = tags(row)
      if (!selectedTags.every((t) => has.includes(t))) return false
    }
    if (people && selectedPeople.length > 0) {
      const has = people(row)
      if (!selectedPeople.every((p) => has.includes(p))) return false
    }
    return true
  })
}

/**
 * One row at random, never `excludeId` when there is anything else to pick
 * (so "Pick again" always changes the answer). undefined for an empty list.
 * `random` is injectable for tests (defaults to Math.random).
 */
export function pickRandom<T extends { id: string }>(
  rows: readonly T[],
  excludeId?: string | null,
  random: () => number = Math.random,
): T | undefined {
  const pool = rows.length > 1 && excludeId ? rows.filter((r) => r.id !== excludeId) : rows
  if (pool.length === 0) return undefined
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
}

/** The add field's accessible name: the placeholder without its trailing ellipsis. */
export function labelFromPlaceholder(placeholder: string): string {
  return placeholder.replace(/…$/, '')
}

/** A person's chip label: emoji (when set) and name. */
export const personLabel = (p: { name: string; emoji?: string | undefined }) =>
  p.emoji ? `${p.emoji} ${p.name}` : p.name

/** Rows that carry `from`, with whether they already carry `to` (then renaming is a merge). */
export function renameTagPlan<T>(
  rows: readonly T[],
  tagsOf: (row: T) => readonly string[],
  from: string,
  to: string,
): { row: T; alreadyHasTarget: boolean }[] {
  if (from === to) return []
  return rows.flatMap((row) => {
    const has = tagsOf(row)
    return has.includes(from) ? [{ row, alreadyHasTarget: has.includes(to) }] : []
  })
}

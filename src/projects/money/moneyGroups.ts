import type { MoneyUber } from '../../lib/db'
import type { CategoryRow } from './moneyStats'

// Soldi month view: categoria < macro < uber (12/12/2026). The map lives only
// in ~/life (money/data/category-macros.tsv: category → macro, and
// category-groups.tsv: macro → uber); scripts/life-money-link.ts reads both
// and sends each row's macro and uber with the link. GreenBooks and this repo
// never hold the map (the repo is public, category names are personal).
// Pure: no React, no Dexie, loadable by plain node.
//
// Uber categories are for money out only: need, want, debiti (loans, never
// spend), gestioni (reconciliation, never spend). Income and investments have
// a macro but no uber. A category with no macro is "da assegnare".

export const MONEY_UBERS = ['need', 'want', 'debiti', 'gestioni'] as const satisfies readonly MoneyUber[]
export const UBER_LABEL: Record<MoneyUber, string> = {
  need: '🐜 Need',
  want: '🐞 Want',
  debiti: '💸 Debiti',
  gestioni: '🔧 Gestioni',
}
/** Longest macro name. MUST match the CHECK in supabase/migrations/20261212120000_money_totals_groups.sql. */
export const MAX_MACRO_LENGTH = 100
/** Longest category emoji (joined emojis take many units). MUST match the CHECK in 20261219120000_money_totals_emoji.sql. */
export const MAX_EMOJI_LENGTH = 32
/** The macro every loan category falls into when the map has no row for it. */
export const LOANS_MACRO = 'Prestiti'
/** Label for spend with no macro. */
export const UNASSIGNED = 'Da assegnare'
/** Top-level label for money out that is neither Need nor Want (no macro, or a macro with no spend uber). */
export const OUTSIDE = 'Fuori da Need/Want'

export function isMoneyUber(v: unknown): v is MoneyUber {
  return typeof v === 'string' && (MONEY_UBERS as readonly string[]).includes(v)
}

export interface Group {
  macro: string | null
  uber: MoneyUber | null
}

export interface GroupMap {
  macros: Map<string, string>
  ubers: Map<string, MoneyUber | null>
}

export type GroupMapResult = { ok: true; map: GroupMap } | { ok: false; errors: string[] }

/** Tab-separated rows with a header line; `#` lines and blank lines are skipped. */
function tsvRows(text: string, header: string, where: string, err: (m: string) => void): string[][] {
  const lines = text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '' && !l.startsWith('#'))
  if (lines.length === 0 || lines[0]!.split('\t')[0]!.trim() !== header) {
    err(`${where}: the first line must start with "${header}"`)
    return []
  }
  return lines.slice(1).map((l) => l.split('\t').map((c) => c.trim()))
}

/**
 * Parse category-macros.tsv (category, macro, note) and category-groups.tsv
 * (macro, uber with "-" for none). Every macro in the first must exist in the
 * second; uber names are case-insensitive ("Need" → need).
 */
export function parseGroupMap(categoryMacros: string, macroUbers: string): GroupMapResult {
  const errors: string[] = []
  const err = (m: string) => errors.push(m)
  const ubers = new Map<string, MoneyUber | null>()
  for (const [i, r] of tsvRows(macroUbers, 'macro', 'category-groups.tsv', err).entries()) {
    const [macro = '', uberRaw = ''] = r
    const uber = uberRaw.toLowerCase()
    if (!macro || macro.length > MAX_MACRO_LENGTH) err(`category-groups.tsv row ${i + 1}: bad macro "${macro}"`)
    else if (uber !== '-' && !isMoneyUber(uber))
      err(`category-groups.tsv row ${i + 1}: uber "${uberRaw}" must be one of ${MONEY_UBERS.join(', ')} or -`)
    else if (ubers.has(macro)) err(`category-groups.tsv: "${macro}" appears twice`)
    else ubers.set(macro, uber === '-' ? null : (uber as MoneyUber))
  }
  const macros = new Map<string, string>()
  for (const [i, r] of tsvRows(categoryMacros, 'category', 'category-macros.tsv', err).entries()) {
    const [category = '', macro = ''] = r
    if (!category || !macro) err(`category-macros.tsv row ${i + 1}: category and macro are required`)
    else if (!ubers.has(macro))
      err(`category-macros.tsv: macro "${macro}" (for "${category}") is not in category-groups.tsv`)
    else if (macros.has(category)) err(`category-macros.tsv: "${category}" appears twice`)
    else macros.set(category, macro)
  }
  return errors.length ? { ok: false, errors } : { ok: true, map: { macros, ubers } }
}

/** A category's group: the map first; loans (kind pass or "… Debiti") fall into Prestiti; else unassigned. */
export function groupFor(category: string, kind: string, map: GroupMap): Group {
  let macro = map.macros.get(category) ?? null
  if (macro === null && (kind === 'pass' || /(^|\s)Debiti$/.test(category)) && map.ubers.has(LOANS_MACRO))
    macro = LOANS_MACRO
  if (macro === null) return { macro: null, uber: null }
  return { macro, uber: map.ubers.get(macro) ?? null }
}

/** Attach the group to every line (for the link script). */
export function withGroups<T extends { category: string; kind: string }>(
  lines: readonly T[],
  map: GroupMap,
): (T & Group)[] {
  return lines.map((l) => ({ ...l, ...groupFor(l.category, l.kind, map) }))
}

/** category-emoji.tsv (written by ~/life's GreenBooks sync): category → emoji. Bad rows are skipped: an emoji is only decoration. */
export function parseEmojiMap(text: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const line of text.split(/\r?\n/).slice(1)) {
    const [category = '', emoji = ''] = line.split('\t').map((c) => c.trim())
    if (category && emoji && emoji.length <= MAX_EMOJI_LENGTH) out.set(category, emoji)
  }
  return out
}

/** Attach each category's emoji (null when it has none) to every line (for the link script). */
export function withEmojis<T extends { category: string }>(
  lines: readonly T[],
  emojis: ReadonlyMap<string, string>,
): (T & { emoji: string | null })[] {
  return lines.map((l) => ({ ...l, emoji: emojis.get(l.category) ?? null }))
}

/** Per category, the emoji carried by its newest row that has one. */
export function emojiIndex(
  lines: readonly { month: string; category: string; emoji?: string | null }[],
): Map<string, string> {
  const newest = new Map<string, { month: string; emoji: string }>()
  for (const l of lines) {
    if (!l.emoji) continue
    const old = newest.get(l.category)
    if (!old || l.month > old.month) newest.set(l.category, { month: l.month, emoji: l.emoji })
  }
  return new Map([...newest].map(([c, e]) => [c, e.emoji]))
}

// --- The month view ---------------------------------------------------------------

/** Per category, its group as carried by the newest row that has one. */
export function groupIndex(
  lines: readonly {
    month: string
    category: string
    macro?: string | null
    uber?: MoneyUber | null
  }[],
): Map<string, Group> {
  const out = new Map<string, Group & { month: string }>()
  for (const l of lines) {
    const macro = l.macro ?? null
    if (macro === null) continue
    const old = out.get(l.category)
    if (!old || l.month > old.month) out.set(l.category, { month: l.month, macro, uber: l.uber ?? null })
  }
  return new Map([...out].map(([c, g]) => [c, { macro: g.macro, uber: g.uber }]))
}

export interface SpendNode {
  /** Uber key ('need', 'want' or 'none'), macro name, or category name. */
  id: string
  label: string
  value: number
  budget: number | null
  over: number
  /** Children one level down (uber → macro → category); empty for a category. */
  children: SpendNode[]
}

const byValue = (a: SpendNode, b: SpendNode) => b.value - a.value || a.label.localeCompare(b.label)

/**
 * Spend rows (recurring and one-off, from categoryRows) as a tree uber → macro
 * → category. Only money out counts: rows at or below zero (refunds) are left
 * out. Debiti and gestioni never come here (they are not spend); a spend
 * category with no macro, or a macro with no uber, goes under "Da assegnare".
 */
export function spendTree(rows: readonly CategoryRow[], groups: ReadonlyMap<string, Group>): SpendNode[] {
  const ubers = new Map<string, Map<string, SpendNode[]>>()
  for (const r of rows) {
    if (r.value <= 0) continue
    const g = groups.get(r.category)
    const uber = g?.uber === 'need' || g?.uber === 'want' ? g.uber : 'none'
    // Outside Need/Want: a category with a macro but no spend uber (e.g. Investimenti) keeps its macro.
    const macro = g?.macro ?? UNASSIGNED
    const leaf: SpendNode = {
      id: r.category,
      label: r.category,
      value: r.value,
      budget: r.budget,
      over: r.over,
      children: [],
    }
    let macros = ubers.get(uber)
    if (!macros) ubers.set(uber, (macros = new Map()))
    macros.set(macro, [...(macros.get(macro) ?? []), leaf])
  }
  const sum = (ns: readonly SpendNode[], f: (n: SpendNode) => number | null) => {
    const vs = ns.map(f).filter((v): v is number => v !== null)
    return vs.length ? vs.reduce((a, b) => a + b, 0) : null
  }
  const node = (id: string, label: string, children: SpendNode[]): SpendNode => ({
    id,
    label,
    value: sum(children, (n) => n.value) ?? 0,
    budget: sum(children, (n) => n.budget),
    over: sum(children, (n) => n.over) ?? 0,
    children: children.sort(byValue),
  })
  return [...ubers]
    .map(([uber, macros]) =>
      node(
        uber,
        uber === 'none' ? OUTSIDE : UBER_LABEL[uber as MoneyUber],
        [...macros].map(([m, leaves]) => node(m, m, leaves)),
      ),
    )
    .sort(byValue)
}

/** Fold the smallest slices into one "Altro" node so a donut stays readable: at most `max` slices, so the 7 biggest + Altro. */
export function foldSmall(nodes: readonly SpendNode[], max = 8): SpendNode[] {
  if (nodes.length <= max) return [...nodes]
  const keep = nodes.slice(0, max - 1)
  const rest = nodes.slice(max - 1)
  return [
    ...keep,
    {
      id: '__altro__',
      label: 'Altro',
      value: rest.reduce((a, n) => a + n.value, 0),
      budget: null,
      over: 0,
      children: [...rest],
    },
  ]
}

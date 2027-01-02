// Pure part of the Things → Oggi mirror used by `npm run sync` (scripts/sync.ts):
// turns the open to-dos tagged 🚨 / 🎯 / 🐌 into the Oggi link's lines
// ("!" = Urgenze, plain = focus, "~" = In ritardo). Kept free of files so
// it is unit-tested (syncThings.test.ts).
import { LIFE_CAPS } from '../src/projects/life/model/constants.ts'
import type { Todo, TodosFile } from './todosFile.ts'

export type ThingsTag = 'urgent' | 'focus' | 'late'

/** The Things tag names (exact) behind each Oggi subsection. */
export const THINGS_TAGS: Record<ThingsTag, string> = { urgent: '🚨', focus: '🎯', late: '🐌' }

const LEADING_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\uFE0F|\u200D|\s)+/u

/** The Things title as Oggi shows it: no emoji prefix, no "!"/"~" marker of its own. */
export function cleanTitle(name: string): string {
  return name
    .replace(LEADING_EMOJI, '')
    .replace(/^[!~\s]+/, '')
    .trim()
}

export interface OggiLines {
  lines: string[]
  /** Titles left out per subsection because it was full (counts only). */
  dropped: Record<ThingsTag, number>
}

/**
 * Builds the Oggi lines. A to-do with several of the tags lands once, in the
 * first of 🚨 → 🎯 → 🐌. Each subsection is capped like the app's validator
 * (3 focus, 6 urgent, 6 late), in Things' order; the rest is counted in `dropped`.
 */
export function oggiLines(byTag: Record<ThingsTag, string[]>): OggiLines {
  const seen = new Set<string>()
  const caps: Record<ThingsTag, number> = {
    urgent: LIFE_CAPS.dayFocusUrgent,
    focus: LIFE_CAPS.dayFocus,
    late: LIFE_CAPS.dayFocusLate,
  }
  const prefix: Record<ThingsTag, string> = { urgent: '!', focus: '', late: '~' }
  const lines: string[] = []
  const dropped: Record<ThingsTag, number> = { urgent: 0, focus: 0, late: 0 }
  for (const tag of ['urgent', 'focus', 'late'] as const) {
    let n = 0
    for (const raw of byTag[tag]) {
      const title = cleanTitle(raw).slice(0, LIFE_CAPS.dayFocusTitle)
      const key = title.toLowerCase()
      if (!title || seen.has(key)) continue
      seen.add(key)
      if (n >= caps[tag]) {
        dropped[tag]++
        continue
      }
      lines.push(prefix[tag] + title)
      n++
    }
  }
  return { lines, dropped }
}

/**
 * The titles of the open to-dos behind each subsection, by area, list, section
 * and day (without a day last), like Things lists them: the order decides who
 * is cut when a subsection is full.
 */
export function taggedTitles(d: TodosFile): Record<ThingsTag, string[]> {
  const at = new Map(d.lists.map((l, i) => [l.id, i]))
  const place = (t: Todo): number[] => {
    const i = at.get(t.list ?? '') ?? -1
    const l = d.lists[i]
    return [at.get(l?.area ?? l?.id ?? '') ?? -1, i, l?.sections.indexOf(t.section ?? '') ?? -1]
  }
  const compare = (a: Todo, b: Todo): number => {
    const pb = place(b)
    const byPlace = place(a)
      .map((n, i) => n - pb[i]!)
      .find((n) => n !== 0)
    return byPlace ?? ((a.planned ?? '9').localeCompare(b.planned ?? '9') || (a.rank ?? 0) - (b.rank ?? 0))
  }
  const open = d.todos.filter((t) => t.state === 'open').sort(compare)
  const of = (tag: ThingsTag) => open.filter((t) => t.tags.includes(THINGS_TAGS[tag])).map((t) => t.title)
  return { urgent: of('urgent'), focus: of('focus'), late: of('late') }
}

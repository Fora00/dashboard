// Which courses a learner may see (L23, Learning shareable per course). Pure: no Dexie, no network, unit-tested.
//
// Signed out and the owner see everything (local-first, unchanged). A signed-in guest sees only the course ids in
// her grants (learning_course_grants, cached on the device by src/lib/learningAccess.ts); `vocabolario` is
// grantable as its own item. A course group (courseGroups) is never granted itself: on /sharing it is a shortcut
// that ticks all of its items.
import { courseGroups, courseMetas, type CourseGroupId } from '../courses/registry'
import { VOCAB_COURSE_ID } from '../vocab/progress'
import { LANGS, type Lang } from '../vocab/types'

export type CourseAccess = { all: true } | { all: false; courses: ReadonlySet<string> }

export const ALL_COURSES: CourseAccess = { all: true }

/**
 * The access of the current viewer. `signedIn` false = everything (signed out). `owner` true = everything;
 * undefined = still being resolved. `grants` = the cached grants of this user, undefined if none were ever fetched.
 * Returns undefined while it cannot tell yet: the grants were never fetched (a guest who has just signed in must not
 * read "no course shared with you"), or there are none and this may still be the owner, who has no grants of her own.
 */
export function resolveAccess(input: {
  signedIn: boolean | undefined
  owner: boolean | undefined
  grants: readonly string[] | undefined
}): CourseAccess | undefined {
  if (input.signedIn === false) return ALL_COURSES
  if (input.signedIn === undefined) return undefined
  if (input.owner === true) return ALL_COURSES
  if (!input.grants || (input.owner === undefined && input.grants.length === 0)) return undefined
  return { all: false, courses: new Set(input.grants) }
}

/** Whether `courseId` (a course id or `vocabolario`) is visible; false while access is unknown. */
export function canSee(access: CourseAccess | undefined, courseId: string): boolean {
  if (!access) return false
  return access.all || access.courses.has(courseId)
}

/** The rows of the visible courses only (progress, Ripasso rows, positions…). */
export function visibleRows<T extends { courseId: string }>(access: CourseAccess | undefined, rows: readonly T[]): T[] {
  return rows.filter((r) => canSee(access, r.courseId))
}

/** The language course behind each Vocabolario language. */
export const LANG_COURSE: Record<Lang, string> = { es: 'spagnolo', fr: 'francese', de: 'tedesco', ru: 'russo' }

/**
 * The Vocabolario languages this viewer sees: all four signed out and for the owner; a guest only the languages
 * whose course she was granted (Tedesco only -> only German). A guest granted Vocabolario without any language
 * course sees all four (the grant alone means the whole Vocabolario). Empty while access is unknown.
 */
export function visibleLangs(access: CourseAccess | undefined): Lang[] {
  if (!access) return []
  if (access.all) return [...LANGS]
  const granted = LANGS.filter((l) => access.courses.has(LANG_COURSE[l]))
  return granted.length ? granted : [...LANGS]
}

// --- Grantable items, grouped like the Learning home (for /sharing) ---------------------------------------------

export interface GrantItem {
  id: string
  emoji: string
  title: string
}

export interface GrantGroup {
  id: CourseGroupId
  emoji: string
  title: string
  items: GrantItem[]
}

/** Where Vocabolario sits (same place as its row on the Learning home). */
const VOCAB_GROUP: CourseGroupId = 'lingue'

export const VOCAB_ITEM: GrantItem = { id: VOCAB_COURSE_ID, emoji: '🗂️', title: 'Vocabolario' }

/** Every grantable item by group, in registry order; Vocabolario last in its group. */
export function grantGroups(): GrantGroup[] {
  return courseGroups.map((g) => ({
    id: g.id,
    emoji: g.emoji,
    title: g.title,
    items: [
      ...courseMetas
        .filter((m) => m.group === g.id)
        .map((m) => ({ id: m.id, emoji: m.emoji, title: m.title.split(':')[0]!.trim() })),
      ...(g.id === VOCAB_GROUP ? [VOCAB_ITEM] : []),
    ],
  }))
}

/** Every grantable id (course ids plus `vocabolario`). */
export function grantableIds(): string[] {
  return grantGroups().flatMap((g) => g.items.map((i) => i.id))
}

/** Sorted, de-duplicated, only known ids: what is sent to the server. */
export function normaliseGrants(ids: readonly string[]): string[] {
  const known = new Set(grantableIds())
  return [...new Set(ids)].filter((id) => known.has(id)).sort()
}

/** Tick or untick one item. */
export function toggleGrant(selected: readonly string[], id: string): string[] {
  return normaliseGrants(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
}

/** 'all' | 'some' | 'none' of a group's items are ticked. */
export function groupState(selected: readonly string[], group: GrantGroup): 'all' | 'some' | 'none' {
  const n = group.items.filter((i) => selected.includes(i.id)).length
  return n === 0 ? 'none' : n === group.items.length ? 'all' : 'some'
}

/** The group shortcut: ticks every item of the group, or unticks them all when they are all ticked already. */
export function toggleGroup(selected: readonly string[], group: GrantGroup): string[] {
  const ids = group.items.map((i) => i.id)
  return normaliseGrants(
    groupState(selected, group) === 'all' ? selected.filter((x) => !ids.includes(x)) : [...selected, ...ids],
  )
}

/** "Disegno, Spagnolo, Vocabolario": a link's or a guest's courses in words. */
export function grantLabel(ids: readonly string[]): string {
  const byId = new Map(grantGroups().flatMap((g) => g.items.map((i) => [i.id, i] as const)))
  return ids.map((id) => byId.get(id)?.title ?? id).join(', ')
}

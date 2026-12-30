import { LIFE_CAPS } from './constants.ts'
import { addDays } from './dates.ts'

// Today's focus ("Focus di oggi"): pure helpers. Lines are free text; the
// rows live in life_day_focus (see lifeSync.ts). Not part of the week plan,
// summary or export.

/** Deterministic id of a day-focus row: `${day}:${slot}`, slot 0-2. */
export function dayFocusId(day: string, slot: number): string {
  return `${day}:${slot}`
}

// Leading list markers a paste may carry: bullets, dashes, checkboxes, "1." /
// "1)" numbering and the 🎯 tag.
const LEAD = /^(?:[-*•▪◦]\s+|\[[ xX]?\]\s*|\d+[.)]\s+|🎯\s*)+/u

/**
 * One title per non-empty line, list markers stripped, trimmed, each cut to
 * LIFE_CAPS.dayFocusTitle. No limit here: the caller takes what fits.
 */
export function parseFocusLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim().replace(LEAD, '').trim().slice(0, LIFE_CAPS.dayFocusTitle))
    .filter((l) => l.length > 0)
}

/** Free focus slots (0-2) given the slots already taken, lowest first. */
export function freeSlots(taken: Iterable<number>): number[] {
  const used = new Set(taken)
  return Array.from({ length: LIFE_CAPS.dayFocus }, (_, i) => i).filter((i) => !used.has(i))
}

/** Urgent lines ("Urgenze") live in slots 3-8, outside the 3-line focus. */
export const URGENT_FIRST_SLOT = LIFE_CAPS.dayFocus

/** Overdue lines ("In ritardo", Things tag 🐌) live in slots 9-14, after the urgent ones. */
export const LATE_FIRST_SLOT = URGENT_FIRST_SLOT + LIFE_CAPS.dayFocusUrgent

/** A line that counts in the Oggi percentage, everywhere: one of the 3 focus lines (slots 0-2), not cancelled.
 *  Urgent and overdue lines never count. */
export function isFocusLine(f: { slot: number; cancelled?: boolean | undefined }): boolean {
  return f.slot < URGENT_FIRST_SLOT && !f.cancelled
}

export function isUrgentSlot(slot: number): boolean {
  return slot >= URGENT_FIRST_SLOT && slot < LATE_FIRST_SLOT
}

export function isLateSlot(slot: number): boolean {
  return slot >= LATE_FIRST_SLOT
}

/** Free urgent slots (3-8) given the slots already taken, lowest first. */
export function freeUrgentSlots(taken: Iterable<number>): number[] {
  const used = new Set(taken)
  return Array.from({ length: LIFE_CAPS.dayFocusUrgent }, (_, i) => URGENT_FIRST_SLOT + i).filter((i) => !used.has(i))
}

/** Free late slots (9-14) given the slots already taken, lowest first. */
export function freeLateSlots(taken: Iterable<number>): number[] {
  const used = new Set(taken)
  return Array.from({ length: LIFE_CAPS.dayFocusLate }, (_, i) => LATE_FIRST_SLOT + i).filter((i) => !used.has(i))
}

/** A title starting with "~" is overdue ("In ritardo"): `{ late: true, title }` without the mark. */
export function splitLate(raw: string): { late: boolean; title: string } {
  const t = raw.trim()
  return t.startsWith('~') ? { late: true, title: t.replace(/^~+\s*/, '') } : { late: false, title: t }
}

/** A title starting with "!" is urgent: `{ urgent: true, title }` without the mark. */
export function splitUrgent(raw: string): { urgent: boolean; title: string } {
  const t = raw.trim()
  return t.startsWith('!') ? { urgent: true, title: t.replace(/^!+\s*/, '') } : { urgent: false, title: t }
}

/**
 * Days on the board per title: how many consecutive days, ending on `day`, a
 * line with the same (exact) title has been in the daily focus. Counts `day`
 * itself (titles not on `day` are left out); a day without the title resets the
 * streak. Rows after `day` are ignored.
 */
export function focusStreaks(rows: Iterable<{ day: string; title: string }>, day: string): Map<string, number> {
  const daysOf = new Map<string, Set<string>>()
  for (const r of rows) {
    if (r.day > day) continue
    const set = daysOf.get(r.title) ?? new Set<string>()
    set.add(r.day)
    daysOf.set(r.title, set)
  }
  const out = new Map<string, number>()
  for (const [title, days] of daysOf) {
    let n = 0
    while (days.has(addDays(day, -n))) n++
    if (n > 0) out.set(title, n)
  }
  return out
}

/**
 * "Ieri": yesterday's focus lines still to close, by slot. Only the 3-line
 * focus (overdue lines have their own section), neither done nor cancelled,
 * and not on today's list again under the same title.
 */
export function openYesterday<T extends { slot: number; title: string; done: boolean; cancelled?: boolean }>(
  yesterday: readonly T[],
  today: readonly { title: string }[],
): T[] {
  const norm = (t: string) => t.trim().toLowerCase()
  const again = new Set(today.map((r) => norm(r.title)))
  return yesterday
    .filter((r) => r.slot < LIFE_CAPS.dayFocus && !r.done && !r.cancelled && !again.has(norm(r.title)))
    .sort((a, b) => a.slot - b.slot)
}

// Habit-history import (HB-AUTO B2): seeds the "Storico modifiche" of existing
// habits with changes made before the history existed, reconstructed from
// Life. The data never lives in the repo: it arrives through the import hub
// (#/import?habit-history=<d>, `d` = base64url of UTF-8 JSON, like the habits
// plan link), is previewed, and is written on an explicit tap with source
// 'ricostruito'. Pure: no React, no Dexie (the apply is habitHistoryApply.ts).
//
// The JSON: { "rows": [ … ] } (or the bare array). One row:
//   habitName | habitId   which habit (exact name, archived habits included;
//                         two habits with that name = the row is refused)
//   validFrom             'YYYY-MM-DD', the day the change counted from (not in the future)
//   kind?                 'edit' (default) | 'create' | 'archive' | 'unarchive' | 'note'
//   changes?              the lines to show ("Tolleranza: 2 → 4 scivoloni a settimana");
//                         omitted = derived from the patches (habitChangeLines)
//   note?                 short reason
//   rulesPatch?           the rules AFTER the change, as fields of a habit ({ "grace": 4 });
//                         null clears a field. Omitted = the row only documents
//   beforePatch?          the rules just BEFORE it, same shape (omitted = as they were)
// Rows of one habit are applied oldest first; each starts from the rules valid
// the day before it (habitVersions.ts rulesAt: the history already stored plus
// the rows before it in the file, else the current habit), so a chain of
// changes rebuilds the past step by step. Ids are derived from the content, so
// importing the same file twice writes nothing new.

import type { Habit, HabitRules, HabitVersion, HabitVersionKind } from '../../lib/db'
import { addDays, isDateKey } from '../../lib/dates.ts'
import { decodeLinkParam, toBase64Url } from '../../lib/base64url.ts'
import { uuidV5 } from '../../lib/uuidV5.ts'
import {
  MAX_CHANGE_LENGTH,
  MAX_VERSION_CHANGES,
  MAX_VERSION_NOTE_LENGTH,
  RULE_KEYS,
  VERSION_KINDS,
  cleanRules,
  habitChangeLines,
  rulesAt,
  rulesOf,
  sortVersions,
} from './habitVersions.ts'

/** Same budget as the habits plan link. */
export const HABIT_HISTORY_LINK_MAX_PARAM = 20_000
/** At most this many rows in one link. */
export const MAX_HISTORY_ROWS = 300

// Namespace for rebuilt version ids. NEVER change it: the same row must get the same id on every import.
const HISTORY_NAMESPACE = '0f6e2d0a-5b7e-4c56-9d3c-2b1d7c4e8a11'

type Patch = Partial<Record<(typeof RULE_KEYS)[number], unknown>>

/** One row of the file, validated. */
export interface HistoryItem {
  habitName?: string
  habitId?: string
  validFrom: string
  kind: HabitVersionKind
  changes?: string[]
  note?: string
  rulesPatch?: Patch
  beforePatch?: Patch
}

export type Parsed = { ok: true; rows: HistoryItem[] } | { ok: false; errors: string[] }

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

function patchOf(raw: unknown, where: string, errors: string[]): Patch | undefined {
  if (raw === undefined) return undefined
  if (!isObj(raw)) {
    errors.push(`${where}: must be an object of habit fields`)
    return undefined
  }
  const out: Patch = {}
  for (const [k, v] of Object.entries(raw)) {
    if (!(RULE_KEYS as readonly string[]).includes(k)) errors.push(`${where}: ${k} is not a habit rule`)
    else out[k as keyof Patch] = v
  }
  return out
}

/** The file's rows, validated (shape only: habits are matched by planHistoryImport). Pure. */
export function parseHabitHistoryJson(text: string, today: string): Parsed {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['Not valid JSON'] }
  }
  const list = Array.isArray(raw) ? raw : isObj(raw) && Array.isArray(raw.rows) ? raw.rows : null
  if (!list) return { ok: false, errors: ['Expected { "rows": [ … ] }'] }
  if (list.length === 0) return { ok: false, errors: ['No rows'] }
  if (list.length > MAX_HISTORY_ROWS) return { ok: false, errors: [`At most ${MAX_HISTORY_ROWS} rows`] }
  const errors: string[] = []
  const rows: HistoryItem[] = []
  list.forEach((r: unknown, i: number) => {
    const where = `Row ${i + 1}`
    if (!isObj(r)) return void errors.push(`${where}: not an object`)
    const habitName = typeof r.habitName === 'string' && r.habitName.trim() ? r.habitName.trim() : undefined
    const habitId = typeof r.habitId === 'string' && r.habitId.trim() ? r.habitId.trim() : undefined
    if (!habitName && !habitId) errors.push(`${where}: habitName or habitId is required`)
    const validFrom = r.validFrom
    if (!isDateKey(validFrom)) errors.push(`${where}: validFrom must be YYYY-MM-DD`)
    else if (validFrom > today) errors.push(`${where}: validFrom ${validFrom} is in the future`)
    const kind = r.kind ?? 'edit'
    if (!(VERSION_KINDS as readonly unknown[]).includes(kind))
      errors.push(`${where}: unknown kind ${JSON.stringify(kind)}`)
    let changes: string[] | undefined
    if (r.changes !== undefined) {
      if (!Array.isArray(r.changes) || r.changes.some((c) => typeof c !== 'string'))
        errors.push(`${where}: changes must be a list of strings`)
      else if (r.changes.length > MAX_VERSION_CHANGES) errors.push(`${where}: at most ${MAX_VERSION_CHANGES} changes`)
      else
        changes = (r.changes as string[])
          .map((c) => c.trim())
          .filter(Boolean)
          .map((c) => c.slice(0, MAX_CHANGE_LENGTH))
    }
    if (r.note !== undefined && typeof r.note !== 'string') errors.push(`${where}: note must be a string`)
    const note = typeof r.note === 'string' ? r.note.trim().slice(0, MAX_VERSION_NOTE_LENGTH) || undefined : undefined
    const rulesPatch = patchOf(r.rulesPatch, `${where} rulesPatch`, errors)
    const beforePatch = patchOf(r.beforePatch, `${where} beforePatch`, errors)
    if (!isDateKey(validFrom)) return
    rows.push({
      ...(habitName ? { habitName } : {}),
      ...(habitId ? { habitId } : {}),
      validFrom,
      kind: kind as HabitVersionKind,
      ...(changes ? { changes } : {}),
      ...(note ? { note } : {}),
      ...(rulesPatch ? { rulesPatch } : {}),
      ...(beforePatch ? { beforePatch } : {}),
    })
  })
  return errors.length ? { ok: false, errors } : { ok: true, rows }
}

/** A link's `d` → the validated rows. */
export function decodeHabitHistoryParam(d: string, today: string): Parsed {
  const t = decodeLinkParam(d)
  if (!t.ok) return t
  return t.text.trim() ? parseHabitHistoryJson(t.text, today) : { ok: false, errors: ['The import link is empty'] }
}

/** The hub link's `d` for a file's JSON text. */
export function encodeHabitHistoryParam(text: string): string {
  return toBase64Url(new TextEncoder().encode(text))
}

/** `base` with `patch` on top: a value is cleaned like a stored rule, null (or an invalid value) clears it. */
function applyPatch(base: HabitRules, patch: Patch | undefined): HabitRules {
  if (!patch) return base
  const out: Record<string, unknown> = { ...base }
  for (const [k, v] of Object.entries(patch)) {
    const clean = v === null ? undefined : (cleanRules({ [k]: v }) as Record<string, unknown>)[k]
    if (clean === undefined) delete out[k]
    else out[k] = clean
  }
  return out as HabitRules
}

export type HistoryPlanRow =
  | {
      status: 'new' | 'update' | 'same'
      habit: Pick<Habit, 'id' | 'name' | 'emoji'>
      version: HabitVersion
    }
  | { status: 'invalid'; label: string; validFrom: string; errors: string[] }

export interface HistoryPlan {
  rows: HistoryPlanRow[]
}

const sameVersion = (a: HabitVersion, b: HabitVersion) =>
  JSON.stringify([a.validFrom, a.kind, a.rules, a.before ?? null, a.changes, a.note ?? null]) ===
  JSON.stringify([b.validFrom, b.kind, b.rules, b.before ?? null, b.changes, b.note ?? null])

/**
 * The rows against the habits and versions on the device: each one matched to its habit and turned into a
 * 'ricostruito' version (rules from the patches on top of the rules valid the day before), 'new', 'update'
 * (same id, different content), 'same' (already there) or 'invalid'. `now` stamps createdAt/updatedAt
 * (0 in previews). Never writes. Pure.
 */
export function planHistoryImport(
  items: readonly HistoryItem[],
  habits: readonly Habit[],
  versions: readonly HabitVersion[],
  now: number,
): HistoryPlan {
  const byName = new Map<string, Habit[]>()
  for (const h of habits) byName.set(h.name, [...(byName.get(h.name) ?? []), h])
  const byId = new Map(habits.map((h) => [h.id, h]))
  const stored = new Map(versions.map((v) => [v.id, v]))
  // Oldest first within a habit, so each row starts from the one before it; file order otherwise.
  const order = items.map((item, i) => ({ item, i })).sort((a, b) => a.item.validFrom.localeCompare(b.item.validFrom))
  const planned = new Map<string, HabitVersion[]>()
  const out: { i: number; row: HistoryPlanRow }[] = []
  for (const { item, i } of order) {
    const label = item.habitName ?? item.habitId ?? '?'
    const matches = item.habitId ? [byId.get(item.habitId)].filter((h): h is Habit => !!h) : (byName.get(label) ?? [])
    if (matches.length !== 1) {
      out.push({
        i,
        row: {
          status: 'invalid',
          label,
          validFrom: item.validFrom,
          errors: [matches.length === 0 ? 'No habit with this name' : `${matches.length} habits have this name`],
        },
      })
      continue
    }
    const habit = matches[0]!
    const changes = item.changes
    const id = uuidV5(
      `${habit.id}|${item.validFrom}|${item.kind}|${JSON.stringify(item.rulesPatch ?? null)}|${(changes ?? []).join('\n')}`,
      HISTORY_NAMESPACE,
    )
    const mine = [
      ...versions.filter((v) => v.habitId === habit.id && v.id !== id),
      ...(planned.get(habit.id) ?? []).filter((v) => v.id !== id),
    ]
    const base = rulesAt(sortVersions(mine), addDays(item.validFrom, -1)) ?? rulesOf(habit)
    const before = applyPatch(base, item.beforePatch)
    const rules = applyPatch(base, item.rulesPatch)
    const lines = changes ?? habitChangeLines(before, rules)
    const version: HabitVersion = {
      id,
      habitId: habit.id,
      validFrom: item.validFrom,
      kind: item.kind,
      rules,
      ...(item.kind === 'create' ? {} : { before }),
      changes: lines,
      ...(item.note ? { note: item.note } : {}),
      source: 'ricostruito',
      createdAt: now,
      updatedAt: now,
    }
    planned.set(habit.id, [...(planned.get(habit.id) ?? []), version])
    const old = stored.get(id)
    const status = !old ? 'new' : sameVersion(old, version) ? 'same' : 'update'
    out.push({ i, row: { status, habit: { id: habit.id, name: habit.name, emoji: habit.emoji }, version } })
  }
  return { rows: out.sort((a, b) => a.i - b.i).map((r) => r.row) }
}

/** The versions applying the plan writes (new + changed). */
export function historyWrites(plan: HistoryPlan): HabitVersion[] {
  return plan.rows.flatMap((r) => (r.status === 'new' || r.status === 'update' ? [r.version] : []))
}

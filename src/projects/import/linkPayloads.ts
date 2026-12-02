import type { LifePlan } from '../../lib/db'
import { decodeHabitsParam, parseHabitsPlanJson, type HabitsPlan } from '../habits/habitsPlan'
import { decodeLinkParam } from '../../lib/base64url'
import {
  decodeDayFocusParam,
  decodeImportParam,
  parseDayFocusJson,
  parseEngineHistoryJson,
  parseWeekJson,
  type DayFocusPlan,
  type EngineHistory,
} from '../life/model'

// Hub decoders for the plain-JSON links (IM3-IM5): their `d` is base64url of
// UTF-8 JSON (no compression), decoded and validated exactly as the kind's own
// page does (/life/oggi, /life/import, /habits/import). The engine history (EA1b) uses
// the same plain-JSON codec, with no page of its own. Pure.

export type Decoded<P> = { ok: true; payload: P } | { ok: false; errors: string[] }

type Text = { ok: true; text: string } | { ok: false; errors: string[] }

function json<P>(decoded: Text, parse: (text: string) => Decoded<P>): Decoded<P> {
  if (!decoded.ok) return decoded
  return decoded.text.trim() ? parse(decoded.text) : { ok: false, errors: ['The import link is empty'] }
}

/** An "Oggi" link's `d` → the day's lines (and optional chores). */
export function decodeOggiPayload(d: string): Decoded<DayFocusPlan> {
  return json(decodeDayFocusParam(d), (text) => {
    const r = parseDayFocusJson(text)
    return r.ok ? { ok: true, payload: r.plan } : r
  })
}

/** A Life week link's `d` → the validated plan and what it carried but the app ignores. */
export interface WeekPayload {
  plan: LifePlan
  warnings: string[]
}

export function decodeWeekPayload(d: string): Decoded<WeekPayload> {
  return json(decodeImportParam(d), (text) => {
    const r = parseWeekJson(text)
    return r.ok ? { ok: true, payload: { plan: r.plan, warnings: r.warnings } } : r
  })
}

/** A habits link's `d` → the habits plan. */
export function decodeHabitsPayload(d: string): Decoded<HabitsPlan> {
  return json(decodeHabitsParam(d), (text) => {
    const r = parseHabitsPlanJson(text)
    return r.ok ? { ok: true, payload: r.plan } : r
  })
}

/** An engine history link's `d` → the validated history (EA1b). */
export function decodeEnginesPayload(d: string): Decoded<EngineHistory> {
  return json(decodeLinkParam(d), (text) => {
    const r = parseEngineHistoryJson(text)
    return r.ok ? { ok: true, payload: r.history } : r
  })
}

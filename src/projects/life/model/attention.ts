import type { LifeAttentionKey, LifePlan, LifeWeek, LifeWeekEngines } from '../../../lib/db'
import { LIFE_CAPS } from './constants.ts'
import { ENGINES, isEngineKey } from './engines.ts'

// Engine attention of a week: where the week's Life work went, per Life Engine
// (plus Me / System), and the week's "lens" engine. Counts only, computed on the
// Mac (~/life/_sync/engine-attention.py) and carried by the week JSON's optional
// `engines` field; stored inside the plan (life_weeks.plan jsonb), like `playbook`.
// Validation lives in validate.ts; this file holds the keys and the UI accessor.

/** Every attention key, canonical order: the 7 engines, then Me and System. */
export const ATTENTION_KEYS: readonly LifeAttentionKey[] = [...ENGINES.map((e) => e.key), 'me', 'system']

export function isAttentionKey(v: unknown): v is LifeAttentionKey {
  return typeof v === 'string' && (ATTENTION_KEYS as readonly string[]).includes(v)
}

function isShare(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= LIFE_CAPS.engineShare
}

/**
 * The week's engines, or null when the plan has none (older plans) or the
 * stored value is malformed (a remote row is never re-validated on pull).
 */
export function weekEngines(week: LifeWeek | LifePlan | null | undefined): LifeWeekEngines | null {
  if (!week) return null
  const plan: LifePlan = 'plan' in week ? week.plan : week
  const e: unknown = plan?.engines
  if (typeof e !== 'object' || e === null || Array.isArray(e)) return null
  const { attention, lens, lensNote } = e as Record<string, unknown>
  if (typeof attention !== 'object' || attention === null || Array.isArray(attention)) return null
  const shares: Partial<Record<LifeAttentionKey, number>> = {}
  let sum = 0
  for (const [k, v] of Object.entries(attention)) {
    if (!isAttentionKey(k) || !isShare(v)) return null
    sum += v
  }
  if (sum > LIFE_CAPS.engineShareSum) return null
  for (const k of ATTENTION_KEYS) {
    const v = (attention as Record<string, unknown>)[k]
    if (typeof v === 'number') shares[k] = v
  }
  if (lens !== null && lens !== undefined && !isEngineKey(lens)) return null
  if (lensNote !== undefined && typeof lensNote !== 'string') return null
  return {
    attention: shares,
    lens: lens ?? null,
    lensNote: typeof lensNote === 'string' ? lensNote.slice(0, LIFE_CAPS.engineLensNote) : '',
  }
}

import type {
  LifeAttentionKey,
  LifeAttentionShares,
  LifeEngineKey,
  LifeEngineWeek,
  LifePlan,
  LifeWeek,
} from '../../../lib/db'
import { ATTENTION_KEYS, weekEngines } from './attention.ts'
import { engineHistoryByWeek, historyShares } from './engineHistory.ts'
import { ENGINES } from './engines.ts'

// Pure formatting of the engine attention (EA2/EA3): the stacked bars of the
// Month page, the one line of the week page and the `## Engines` export lines.
// No React, no Dexie.
//
// Two sources, one job each (RV10), put together by weekAttention():
//   - the shares come only from the engine history row of that same week
//     (lifeEngineWeeks, imported from ~/life/_sync/dashboard/engines-history.json):
//     its `work` shares. No row = not measured: no shares, never zeros;
//   - the lens and its note come from the week plan's `engines`. The plan's own
//     `attention` is never shown: a plan is written before its week starts, so
//     those are the measures of the weeks before.

/** Short labels for the one-line summary. */
export const ATTENTION_SHORT: Record<LifeAttentionKey, string> = {
  'physical-health': 'Health',
  emotions: 'Emo',
  mind: 'Mind',
  relationships: 'Rel',
  career: 'Career',
  money: 'Money',
  environment: 'Env',
  me: 'Me',
  system: 'Sys',
}

export function attentionLabel(key: LifeAttentionKey): string {
  if (key === 'me') return 'Me'
  if (key === 'system') return 'System'
  return ENGINES.find((e) => e.key === key)?.label ?? key
}

/** One stable colour per key: Tailwind classes for the bar segment and the legend dot. */
export const ATTENTION_COLOR: Record<LifeAttentionKey, string> = {
  'physical-health': 'bg-emerald-500 dark:bg-emerald-400',
  emotions: 'bg-rose-500 dark:bg-rose-400',
  mind: 'bg-violet-500 dark:bg-violet-400',
  relationships: 'bg-amber-500 dark:bg-amber-400',
  career: 'bg-sky-500 dark:bg-sky-400',
  money: 'bg-lime-600 dark:bg-lime-400',
  environment: 'bg-teal-600 dark:bg-teal-400',
  me: 'bg-slate-500 dark:bg-slate-400',
  system: 'bg-fuchsia-500 dark:bg-fuchsia-400',
}

export interface AttentionSegment {
  key: LifeAttentionKey
  share: number
  /** Percent of the bar's width (shares are renormalised when the sum is > 100). */
  width: number
}

export interface AttentionBar {
  week: string
  /** Empty when the week has no engines. */
  segments: AttentionSegment[]
  hasEngines: boolean
}

export interface WeekAttention {
  /** The week's measured shares, null when the week has no history row (or an empty one). */
  shares: LifeAttentionShares | null
  lens: LifeEngineKey | null
  lensNote: string
}

/**
 * The attention of one week: its own history row's shares, its plan's lens
 * (see above). A row of another week is ignored: a live query can still hold
 * the previous week's row for a moment while the page changes week.
 */
export function weekAttention(
  week: LifeWeek | LifePlan | null | undefined,
  history: LifeEngineWeek | null | undefined,
): WeekAttention {
  const own = week && history && history.id !== week.week ? null : history
  const plan = weekEngines(week)
  return { shares: historyShares(own), lens: plan?.lens ?? null, lensNote: plan?.lensNote ?? '' }
}

/** The shares over 0, in ATTENTION_KEYS order. */
function positiveShares(shares: LifeAttentionShares): { key: LifeAttentionKey; share: number }[] {
  return ATTENTION_KEYS.flatMap((key) => {
    const share = shares[key] ?? 0
    return share > 0 ? [{ key, share }] : []
  })
}

/** Segments of one week in ATTENTION_KEYS order, zero shares left out. */
export function attentionSegments(
  week: LifeWeek | null | undefined,
  history?: LifeEngineWeek | null,
): AttentionSegment[] {
  const measured = weekAttention(week, history).shares
  if (!measured) return []
  const shares = positiveShares(measured)
  const sum = shares.reduce((a, s) => a + s.share, 0)
  const total = Math.max(sum, 100)
  return shares.map((s) => ({ ...s, width: (s.share / total) * 100 }))
}

/**
 * The last `n` weeks (oldest first, newest last), one bar each: every week
 * with a plan or a history row (the caller filters out future weeks).
 */
export function attentionBars(
  weeks: readonly LifeWeek[],
  n = 8,
  history: readonly LifeEngineWeek[] = [],
): AttentionBar[] {
  const plans = new Map(weeks.map((w) => [w.week, w]))
  const rows = engineHistoryByWeek(history)
  return [...new Set([...plans.keys(), ...rows.keys()])]
    .sort((a, b) => a.localeCompare(b))
    .slice(-n)
    .map((week) => {
      const segments = attentionSegments(plans.get(week), rows.get(week))
      return { week, segments, hasEngines: segments.length > 0 }
    })
}

/**
 * "Attenzione: Rel 55% · Env 8% (lead Env) · Lente: Health": the top two
 * shares, the month lead's share when it is not among them, then the lens.
 * Only the lens when the week was not measured; null with neither.
 */
export function attentionLine(
  week: LifeWeek | LifePlan | null | undefined,
  lead: LifeEngineKey | null,
  history?: LifeEngineWeek | null,
): string | null {
  const { shares, lens } = weekAttention(week, history)
  const lensPart = lens ? [`Lente: ${ATTENTION_SHORT[lens]}`] : []
  if (!shares) return lensPart[0] ?? null
  const top = positiveShares(shares)
    .sort((a, b) => b.share - a.share)
    .slice(0, 2)
  const parts = top.map((s) => `${ATTENTION_SHORT[s.key]} ${s.share}%`)
  if (lead && !top.some((s) => s.key === lead)) {
    parts.push(`${ATTENTION_SHORT[lead]} ${shares[lead] ?? 0}% (lead ${ATTENTION_SHORT[lead]})`)
  }
  return `Attenzione: ${[...parts, ...lensPart].join(' · ')}`
}

/** The `## Engines` block of the week export (measured shares, then the lens), or [] with neither. */
export function engineExportLines(
  week: LifeWeek | LifePlan | null | undefined,
  history?: LifeEngineWeek | null,
): string[] {
  const e = weekAttention(week, history)
  if (!e.shares && !e.lens) return []
  const out = ['## Engines', '']
  if (e.shares) for (const s of positiveShares(e.shares)) out.push(`- ${ATTENTION_SHORT[s.key]} ${s.share}%`)
  else out.push('- Shares: not measured')
  if (e.lens)
    out.push(`- Lens: ${e.lens}${e.lensNote.trim() ? ` — ${e.lensNote.replace(/\s*\n+\s*/g, ' ').trim()}` : ''}`)
  out.push('')
  return out
}

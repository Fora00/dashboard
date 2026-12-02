import type {
  LifeAttentionKey,
  LifeEngineKey,
  LifeEngineWeek,
  LifePlan,
  LifeWeek,
  LifeWeekEngines,
} from '../../../lib/db'
import { ATTENTION_KEYS, weekEngines } from './attention.ts'
import { engineHistoryByWeek, historyEngines } from './engineHistory.ts'
import { ENGINES } from './engines.ts'

// Pure formatting of the engine attention (EA2/EA3): the stacked bars of the
// Month page, the one line of the week page and the `## Engines` export lines.
// No React, no Dexie.
//
// Two sources (EA1b), one precedence, applied by weekAttention():
//   1. the week plan's `engines` (week JSON from /settimana), when it has them:
//      it wins, lens and note included;
//   2. else the engine history row of that week (lifeEngineWeeks, imported
//      from ~/life/_sync/dashboard/engines-history.json): its `work` shares,
//      no lens. Past weeks have no plan, so this is how they get a bar.
// The week export (`## Engines`) stays plan-only: it echoes what the plan said.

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
  /** Where the shares come from (null when none): the plan's `engines` or the engine history. */
  source: AttentionSource | null
}

export type AttentionSource = 'plan' | 'history'

/**
 * The attention of one week: the plan's `engines` when present, else the
 * history row's `work` shares (no lens), else null. See the precedence above.
 */
export function weekAttention(
  week: LifeWeek | LifePlan | null | undefined,
  history: LifeEngineWeek | null | undefined,
): { engines: LifeWeekEngines; source: AttentionSource } | null {
  const fromPlan = weekEngines(week)
  if (fromPlan) return { engines: fromPlan, source: 'plan' }
  const fromHistory = historyEngines(history)
  return fromHistory ? { engines: fromHistory, source: 'history' } : null
}

/** Segments of one week in ATTENTION_KEYS order, zero shares left out. */
export function attentionSegments(
  week: LifeWeek | null | undefined,
  history?: LifeEngineWeek | null,
): AttentionSegment[] {
  const e = weekAttention(week, history)?.engines
  if (!e) return []
  const shares = ATTENTION_KEYS.flatMap((key) => {
    const share = e.attention[key] ?? 0
    return share > 0 ? [{ key, share }] : []
  })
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
      const a = weekAttention(plans.get(week), rows.get(week))
      return {
        week,
        segments: attentionSegments(plans.get(week), rows.get(week)),
        hasEngines: a !== null,
        source: a?.source ?? null,
      }
    })
}

/**
 * "Attenzione: Rel 55% · Env 8% (lead Env) · Lente: Health": the top two
 * shares, the month lead's share when it is not among them, then the lens.
 * Null when the week has no engines.
 */
export function attentionLine(
  week: LifeWeek | LifePlan | null | undefined,
  lead: LifeEngineKey | null,
  history?: LifeEngineWeek | null,
): string | null {
  const e = weekAttention(week, history)?.engines
  if (!e) return null
  const ranked = ATTENTION_KEYS.flatMap((key) => {
    const share = e.attention[key] ?? 0
    return share > 0 ? [{ key, share }] : []
  }).sort((a, b) => b.share - a.share)
  const top = ranked.slice(0, 2)
  const parts = top.map((s) => `${ATTENTION_SHORT[s.key]} ${s.share}%`)
  if (lead && !top.some((s) => s.key === lead)) {
    parts.push(`${ATTENTION_SHORT[lead]} ${e.attention[lead] ?? 0}% (lead ${ATTENTION_SHORT[lead]})`)
  }
  let line = `Attenzione: ${parts.length ? parts.join(' · ') : '—'}`
  if (e.lens) line += ` · Lente: ${ATTENTION_SHORT[e.lens]}`
  return line
}

/** The `## Engines` block of the week export, or [] when the week has none. */
export function engineExportLines(week: LifeWeek | LifePlan | null | undefined): string[] {
  const e = weekEngines(week)
  if (!e) return []
  const out = ['## Engines', '']
  for (const key of ATTENTION_KEYS) {
    const share = e.attention[key] ?? 0
    if (share > 0) out.push(`- ${ATTENTION_SHORT[key]} ${share}%`)
  }
  if (e.lens)
    out.push(`- Lens: ${e.lens}${e.lensNote.trim() ? ` — ${e.lensNote.replace(/\s*\n+\s*/g, ' ').trim()}` : ''}`)
  out.push('')
  return out
}

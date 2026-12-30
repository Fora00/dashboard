// HB4 (owner 2026-12-02): the split of a habit's recent progress by level, as data and words.
// Daily kinds: the last 30 days as 🌱 Minimo / ✅ Pieno / ⚡ Over. Weekly kinds: the last 4 complete
// weeks as ✅ hit / 🌱 held at the Minimo / ✕ missed. Pure: no React, no Dexie.

import { LEVEL_ICON } from './habitLevels'
import { isJudged } from './habitJudge'
import type { HabitStats } from './habitStats'

export type ProgressKey = 'minimo' | 'pieno' | 'over' | 'missed'

export interface ProgressPart {
  key: ProgressKey
  icon: string
  count: number
}

export interface ProgressSplit {
  /** 'days': the last 30 days; 'weeks': the last complete weeks of a weekly habit. */
  unit: 'days' | 'weeks'
  /** Fixed order, zero parts kept (the bar skips them). */
  parts: ProgressPart[]
  total: number
  /** "🌱 4 · ✅ 18 · ⚡ 3" or "ultime 4 settimane: ✅ 2 · 🌱 1 · ✕ 1". */
  text: string
  /** Screen-reader sentence. */
  label: string
}

const MISSED_ICON = '✕'
/** How many complete weeks the weekly split looks at. */
export const SPLIT_WEEKS = 4

/** The progress split of a habit from its stats; null when there is nothing to split yet. */
export function progressSplit(
  s: Pick<HabitStats, 'streakUnit' | 'done30' | 'floor30' | 'over30' | 'lastWeeks'>,
): ProgressSplit | null {
  if (s.streakUnit === 'weeks') {
    // Only weeks with a verdict: a week of rest or without data is neither kept nor missed.
    const weeks = s.lastWeeks.filter((w) => isJudged(w.status)).slice(-SPLIT_WEEKS)
    if (weeks.length === 0) return null
    const minimo = weeks.filter((w) => w.atMinimo).length
    const pieno = weeks.filter((w) => w.hit && !w.atMinimo).length
    const missed = weeks.length - minimo - pieno
    const parts: ProgressPart[] = [
      { key: 'pieno', icon: LEVEL_ICON.pieno, count: pieno },
      { key: 'minimo', icon: LEVEL_ICON.minimo, count: minimo },
      { key: 'missed', icon: MISSED_ICON, count: missed },
    ]
    const text = `ultime ${weeks.length} settimane: ${parts.map((p) => `${p.icon} ${p.count}`).join(' · ')}`
    const label = `Ultime ${weeks.length} settimane: ${pieno} rispettate, ${minimo} al minimo, ${missed} mancate`
    return { unit: 'weeks', parts, total: weeks.length, text, label }
  }
  const minimo = s.floor30
  const over = s.over30
  const pieno = Math.max(0, s.done30 - minimo - over)
  if (minimo + over + pieno === 0) return null
  const parts: ProgressPart[] = [
    { key: 'minimo', icon: LEVEL_ICON.minimo, count: minimo },
    { key: 'pieno', icon: LEVEL_ICON.pieno, count: pieno },
    { key: 'over', icon: LEVEL_ICON.over, count: over },
  ]
  return {
    unit: 'days',
    parts,
    total: minimo + pieno + over,
    text: parts.map((p) => `${p.icon} ${p.count}`).join(' · '),
    label: `Ultimi 30 giorni: ${minimo} al minimo, ${pieno} pieni, ${over} over`,
  }
}

/** Width of each part of the stacked bar, in percent of the total (zero parts omitted, sums to 100). */
export function barWidths(split: Pick<ProgressSplit, 'parts' | 'total'>): { key: ProgressKey; pct: number }[] {
  if (split.total <= 0) return []
  return split.parts.filter((p) => p.count > 0).map((p) => ({ key: p.key, pct: (p.count / split.total) * 100 }))
}

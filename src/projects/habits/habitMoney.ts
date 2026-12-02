// Money habits (M3): a "don't" habit checked against the Soldi monthly totals
// (moneyTotals, filled by the GreenBooks import link), next to the app-limits
// kind in habitMeasure.ts. The habit lists 1-3 spending categories, each with
// a monthly limit (or null = the effective Soldi budget of that category and
// month). A week is judged on its Sunday's month: each category's spend so
// far against the pro-rated share of its limit (limit x days elapsed / days in
// month). All within = hit; any over = missed, naming the category and by how
// much. No data for the month, or data older than STALE_DAYS before the
// Sunday (or today, mid-week) = unverified (never a miss, never a success).
//
// Only monthly totals are stored, and only their latest version: "spend so
// far" is the total as of the month's last import (the newest updatedAt of its
// rows), so the share is pro-rated to that day (`asOf`), capped at the month's
// end. A past week judged later therefore reads its month's pace as of the
// newest data, and the lines say "as of dd/mm".
//
// Pure: no React, no Dexie.

import type { HabitMoneyLimit, MoneyBudget, MoneyBudgetChoice, MoneyTotal } from '../../lib/db'
import { applyBudgets } from '../money/moneyBudgets'
import { addDays as shiftDayKey, dayKey, daysBetween } from '../../lib/dates'
import { euros } from './moneyText.ts'
export { euros, moneyCatsText } from './moneyText.ts'

/** Data older than this many days before the Sunday (or today) leaves the week unverified. */
export const STALE_DAYS = 7

/** One category's month in Soldi: spend as positive cents (net of refunds), budget as positive cents. */
export interface MoneyCatTotal {
  category: string
  spent: number
  budget: number | null
}

export interface MoneyMonth {
  /** Newest updatedAt of the month's rows: when its data last changed (epoch ms). */
  updatedAt: number
  /** By lower-cased category. */
  cats: ReadonlyMap<string, MoneyCatTotal>
}

/** What the money habits read from Soldi. */
export interface MoneySnapshot {
  months: ReadonlyMap<string, MoneyMonth>
  /** Lower-cased categories seen in any month (a name never seen = no evidence, not 0). */
  known: ReadonlySet<string>
}

/** The Soldi rows as a snapshot, with budgets resolved like the Soldi page (GreenBooks + dashboard rules). */
export function moneySnapshot(
  totals: readonly MoneyTotal[],
  rules: readonly MoneyBudget[] = [],
  choices: readonly MoneyBudgetChoice[] = [],
): MoneySnapshot {
  const months = new Map<string, { updatedAt: number; cats: Map<string, MoneyCatTotal> }>()
  const known = new Set<string>()
  if (totals.length === 0) return { months, known }
  let newest = ''
  for (const t of totals) {
    if (t.month > newest) newest = t.month
    const m = months.get(t.month)
    if (!m) months.set(t.month, { updatedAt: t.updatedAt, cats: new Map() })
    else if (t.updatedAt > m.updatedAt) m.updatedAt = t.updatedAt
  }
  // applyBudgets also adds zero-amount lines for a rule's category in a month without a row.
  for (const l of applyBudgets(totals, rules, choices, newest).lines) {
    const m = months.get(l.month)
    if (!m) continue
    const key = l.category.toLowerCase()
    known.add(key)
    m.cats.set(key, {
      category: l.category,
      spent: -l.amount,
      budget: l.budget === null || l.budget === 0 ? null : Math.abs(l.budget),
    })
  }
  return { months, known }
}

/** One category of a money habit in one week. */
export interface MoneyCatWeek {
  category: string
  /** Monthly limit, cents; null = none (the habit says "budget" and Soldi has none that month). */
  limit: number | null
  /** Where the limit came from. */
  from: 'habit' | 'budget' | null
  /** Spend so far in the month, cents; null = the category is not in Soldi (no evidence). */
  spent: number | null
  /** The pro-rated share of the limit up to `asOf`, cents (0 without a limit). */
  allowed: number
  /** Cents past the share (0 = within). */
  over: number
}

/** What the Soldi data proves for one week of a money habit. */
export interface MoneyEvidence {
  kind: 'money'
  /** 'YYYY-MM' of the week's Sunday. */
  month: string
  /** The day the spend is pro-rated to: the month's last import, capped at the month's end. */
  asOf: string
  /** Day of the month of `asOf`, and the month's length. */
  day: number
  days: number
  /** Categories over their share: the week's proven slips. */
  verified: number
  cats: MoneyCatWeek[]
  /** Categories without evidence (not in Soldi, or no limit): neither within nor over. */
  missing: string[]
  /** The largest overshoot as a whole % of its category's pro-rated share (0 = all within; capped at
   *  MAX_OVER_PCT). A money habit's Minimo in % (HB1c) holds the week while this stays at or under it. */
  overPct: number
}

/** The cap of MoneyEvidence.overPct (a share of 0 with spend over it). */
export const MAX_OVER_PCT = 9999

/** The overshoot of one category as a whole % of its share, rounded up. */
export function overPctOf(c: Pick<MoneyCatWeek, 'over' | 'allowed'>): number {
  if (c.over <= 0) return 0
  if (c.allowed <= 0) return MAX_OVER_PCT
  return Math.min(MAX_OVER_PCT, Math.ceil((c.over * 100) / c.allowed))
}

function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Date(y, m, 0).getDate()
}

/**
 * The evidence of the week starting `monday`; null = unverified (no Soldi data
 * for the Sunday's month, data older than STALE_DAYS, or no category with both
 * data and a limit).
 */
export function moneyEvidence(
  limits: readonly HabitMoneyLimit[],
  snap: MoneySnapshot | undefined,
  monday: string,
  today: string,
): MoneyEvidence | null {
  if (!snap || limits.length === 0) return null
  const sunday = shiftDayKey(monday, 6)
  const month = sunday.slice(0, 7)
  const data = snap.months.get(month)
  if (!data) return null
  const imported = dayKey(new Date(data.updatedAt))
  const ref = sunday < today ? sunday : today
  if (daysBetween(imported, ref) > STALE_DAYS) return null
  const days = daysInMonth(month)
  const first = `${month}-01`
  const last = `${month}-${String(days).padStart(2, '0')}`
  const asOf = imported < first ? first : imported > last ? last : imported
  const day = Number(asOf.slice(8, 10))
  const cats = limits.map((l): MoneyCatWeek => {
    const key = l.category.trim().toLowerCase()
    const row = data.cats.get(key)
    const spent = row ? row.spent : snap.known.has(key) ? 0 : null
    const limit = l.monthly ?? row?.budget ?? null
    const from = l.monthly !== null ? 'habit' : limit !== null ? 'budget' : null
    if (spent === null || limit === null) return { category: l.category, limit, from, spent, allowed: 0, over: 0 }
    const allowed = Math.round((limit * day) / days)
    return { category: l.category, limit, from, spent, allowed, over: Math.max(0, spent - allowed) }
  })
  const missing = cats.filter((c) => c.spent === null || c.limit === null).map((c) => c.category)
  if (missing.length === cats.length) return null
  const overPct = Math.max(0, ...cats.map(overPctOf))
  return {
    kind: 'money',
    month,
    asOf,
    day,
    days,
    verified: cats.filter((c) => c.over > 0).length,
    cats,
    missing,
    overPct,
  }
}

/** "dd/mm" of a day key. */
const ddmm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`

/** One line for the tile and the detail (Italian): "spese ok al 12/12" / "sforato al 12/12: Cat A +€62". */
export function moneyEvidenceLine(e: MoneyEvidence): string {
  const over = e.cats.filter((c) => c.over > 0)
  if (over.length === 0) return `spese ok al ${ddmm(e.asOf)}`
  return `sforato al ${ddmm(e.asOf)}: ${over.map((c) => `${c.category} +${euros(c.over)}`).join(', ')}`
}

/** The newest of this week and last week with evidence, for the tile. */
export function latestMoneyEvidence(
  limits: readonly HabitMoneyLimit[],
  snap: MoneySnapshot | undefined,
  thisWeek: string,
  lastWeek: string,
  today: string,
): { week: string; evidence: MoneyEvidence } | null {
  for (const week of [thisWeek, lastWeek]) {
    const evidence = moneyEvidence(limits, snap, week, today)
    if (evidence) return { week, evidence }
  }
  return null
}

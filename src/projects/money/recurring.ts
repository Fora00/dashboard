import type { MoneyKind, MoneyRecurringChoice, MoneyRecurringPick, MoneyTransaction, MoneyUber } from '../../lib/db'
import { ADJUST_CATEGORY } from './moneyStats'

// Soldi recurring payments (MO22, /soldi/ricorrenti). Pure: no React, no
// Dexie, the day passed in, so the same transactions always give the same
// answer. MO27 (cash at month end) reuses `next` to know what is still due.
//
// Spend transactions (amount < 0; not Gestione, not loans: kind pass or uber
// debiti/gestioni) are grouped by their normalized title (normalizeTitle). A
// group is a candidate when its payments come at a regular cadence and for
// similar amounts:
//   monthly / bimonthly / quarterly  the median gap between payments is about
//       1, 2 or 3 months, at least 60% of the gaps are that cadence, the
//       payments fall in at least 4 distinct months (monthly: or, when paid by
//       hand on drifting days, in at least 75% of the months of its span), and there are at most 2
//       payments per month on average (a supermarket visited every week is not
//       a subscription);
//   yearly  the median gap is about a year, in at least 2 distinct years
//       (paid around the same month).
//   amounts  at least 75% of the payments are within 20% (or 50 cents) of the
//       median of their 5 neighbours, so a price change still counts but a
//       group whose amounts jump around does not.
// The owner's choices (money_recurring_choices): a confirmed group is always
// built (with its best guess of cadence) even when the thresholds would drop
// it; a hidden one is kept apart in recurringSections.

export type Cadence = 'monthly' | 'bimonthly' | 'quarterly' | 'yearly'
export const CADENCES: readonly Cadence[] = ['monthly', 'bimonthly', 'quarterly', 'yearly']
export const CADENCE_LABEL: Record<Cadence, string> = {
  monthly: 'mensile',
  bimonthly: 'bimestrale',
  quarterly: 'trimestrale',
  yearly: 'annuale',
}
/** Calendar months between two payments. */
export const CADENCE_MONTHS: Record<Cadence, number> = { monthly: 1, bimonthly: 2, quarterly: 3, yearly: 12 }
/** Payments in a year, for the cost per year. */
export const PER_YEAR: Record<Cadence, number> = { monthly: 12, bimonthly: 6, quarterly: 4, yearly: 1 }
const CADENCE_DAYS: Record<Cadence, number> = { monthly: 30.44, bimonthly: 60.88, quarterly: 91.31, yearly: 365.25 }
/** How many days a gap may be off its cadence and still count as regular. */
const GAP_TOLERANCE: Record<Cadence, number> = { monthly: 8, bimonthly: 12, quarterly: 16, yearly: 31 }
/** Days past the expected payment before a recurring payment counts as gone. */
export const GRACE_DAYS: Record<Cadence, number> = { monthly: 10, bimonthly: 15, quarterly: 20, yearly: 31 }

/** Distinct months with a payment, at least (monthly, bimonthly, quarterly). */
export const MIN_MONTHS = 4
/** Distinct years with a payment, at least (yearly). */
export const MIN_YEARS = 2
/** Share of the gaps that must match the cadence. */
export const MIN_REGULAR_SHARE = 0.6
/** Monthly only: or a payment in at least this share of the months from the first to the last. */
export const MIN_MONTH_COVERAGE = 0.75
/** Payments per month with a payment, at most, on average. */
export const MAX_PER_MONTH = 2
/** A payment is "similar" within this share of its neighbours' median (or MIN_AMOUNT_SLACK cents). */
export const AMOUNT_TOLERANCE = 0.2
export const MIN_AMOUNT_SLACK = 50
/** Share of the payments that must be similar. */
export const MIN_SIMILAR_SHARE = 0.75
/** First seen this many calendar months before today's month or later: "nuovo". */
export const NEW_MONTHS = 3

/** A sparito whose last payment is more than this many calendar months before today's month: in the "vecchi" fold. */
export const OLD_GONE_MONTHS = 12

export type RecurringStatus = 'attivo' | 'nuovo' | 'sparito'

export interface PriceChange {
  /** Day of the first payment at the new price. */
  date: string
  /** Cents, positive (money out). */
  from: number
  to: number
}

export interface Recurring {
  /** The normalized title: the id of the owner's choice. */
  key: string
  /** The most common original title (the latest on a tie). */
  name: string
  /** The most common category (the latest on a tie). */
  category: string
  cadence: Cadence
  /** Typical amount now: the median of the last 3 payments, cents, positive. */
  amount: number
  /** amount × payments per year, cents. */
  perYear: number
  /** Price changes that stayed, oldest first. */
  changes: PriceChange[]
  status: RecurringStatus
  first: string
  last: string
  /** The next expected payment (for 'sparito', the one that never came). */
  next: string
  /** True when the thresholds would not keep it and only the owner's confirmation does. */
  forced: boolean
  /** Its transactions, newest first. */
  tx: MoneyTransaction[]
}

// --- Normalization ----------------------------------------------------------------

const MONTH_WORDS = new Set(
  (
    'gen feb mar apr mag giu lug ago set ott nov dic ' +
    'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'
  ).split(' '),
)

/**
 * The grouping key of a title: lowercase, accents stripped, punctuation and
 * extra spaces gone, trailing numbers and month names dropped ("Netflix
 * 12/2024" and "netflix" are the same key). Never drops the first word. '' for
 * an empty title.
 */
export function normalizeTitle(title: string): string {
  const words = title
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
  let end = words.length
  while (end > 1 && (/^\d+$/.test(words[end - 1]!) || MONTH_WORDS.has(words[end - 1]!))) end--
  return words.slice(0, end).join(' ')
}

// --- Days ---------------------------------------------------------------------

const dayNum = (date: string) =>
  Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
/** 'YYYY-MM-DD' of day `d` of the month `k` months after the month of `date` (d clamped to the month). */
function onDay(date: string, k: number, d: number): string {
  const idx = Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1 + k
  const y = Math.floor(idx / 12)
  const m = (idx % 12) + 1
  return `${y}-${pad(m)}-${pad(Math.min(d, daysIn(y, m)))}`
}
const monthIdx = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1

function median(values: readonly number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const n = s.length
  if (n === 0) return 0
  return n % 2 === 1 ? s[(n - 1) / 2]! : Math.round((s[n / 2 - 1]! + s[n / 2]!) / 2)
}

/**
 * The next expected payment after `last`: one cadence later, on the usual day
 * of the month (the median day of the last 6 payments); of the usual day in
 * the month before, of and after that target, the nearest one.
 */
export function nextPayment(dates: readonly string[], cadence: Cadence): string {
  const sorted = [...dates].sort()
  const last = sorted[sorted.length - 1]!
  const usual = median(sorted.slice(-6).map((d) => Number(d.slice(8, 10))))
  const step = CADENCE_MONTHS[cadence]
  const target = dayNum(onDay(last, step, Number(last.slice(8, 10))))
  let best = onDay(last, step, usual)
  for (const k of [step - 1, step + 1]) {
    const c = onDay(last, k, usual)
    if (c > last && Math.abs(dayNum(c) - target) < Math.abs(dayNum(best) - target)) best = c
  }
  return best
}

// --- Which transactions count ----------------------------------------------------

const NOT_SPEND_UBERS = new Set<MoneyUber>(['debiti', 'gestioni'])

/**
 * The spend transactions the detector looks at: money out, not in the future,
 * not Gestione, not a loan (a category whose newest kind is pass or whose uber
 * is debiti/gestioni).
 */
export function spendTx(
  tx: readonly MoneyTransaction[],
  today: string,
  kinds: ReadonlyMap<string, MoneyKind> = new Map(),
  ubers: ReadonlyMap<string, MoneyUber | null> = new Map(),
): MoneyTransaction[] {
  return tx.filter(
    (t) =>
      t.amount < 0 &&
      t.date <= today &&
      t.category !== ADJUST_CATEGORY &&
      kinds.get(t.category) !== 'pass' &&
      !NOT_SPEND_UBERS.has(ubers.get(t.category) ?? ('' as MoneyUber)),
  )
}

// --- The detector ---------------------------------------------------------------

const byDate = (a: MoneyTransaction, b: MoneyTransaction) =>
  a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? -1 : 1

/** The most common value, the latest on a tie (`items` oldest first). */
export function mostCommon(items: readonly string[]): string {
  const count = new Map<string, number>()
  for (const v of items) count.set(v, (count.get(v) ?? 0) + 1)
  let best = items[items.length - 1]!
  for (let i = items.length - 1; i >= 0; i--) {
    const v = items[i]!
    if (count.get(v)! > count.get(best)!) best = v
  }
  return best
}

/** The cadence whose length is nearest the median gap (and how near). */
function nearestCadence(gaps: readonly number[]): { cadence: Cadence; within: boolean } {
  if (gaps.length === 0) return { cadence: 'monthly', within: false }
  const m = median(gaps)
  let cadence: Cadence = 'monthly'
  for (const c of CADENCES) if (Math.abs(m - CADENCE_DAYS[c]) < Math.abs(m - CADENCE_DAYS[cadence])) cadence = c
  return { cadence, within: Math.abs(m - CADENCE_DAYS[cadence]) <= GAP_TOLERANCE[cadence] }
}

const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(Math.round(b * AMOUNT_TOLERANCE), MIN_AMOUNT_SLACK)
/** Same price: within 1% or 5 cents. */
const same = (a: number, b: number) => Math.abs(a - b) <= Math.max(Math.round(b * 0.01), 5)

/** Share of the payments within tolerance of the median of their 5 neighbours. */
function similarShare(amounts: readonly number[]): number {
  let ok = 0
  for (let i = 0; i < amounts.length; i++) {
    const w = amounts.slice(Math.max(0, i - 2), i + 3)
    if (near(amounts[i]!, median(w))) ok++
  }
  return amounts.length === 0 ? 0 : ok / amounts.length
}

/**
 * Price changes that stayed: a payment off the current price followed by one
 * at its new price, once the current price has been paid at least twice. Only
 * for fixed prices (at least half the payments the same as the one before);
 * a bill that changes every time has no price changes, only its typical amount.
 */
export function priceChanges(payments: readonly { date: string; amount: number }[]): PriceChange[] {
  const a = payments.map((p) => p.amount)
  if (a.length < 3) return []
  let repeats = 0
  for (let i = 1; i < a.length; i++) if (same(a[i]!, a[i - 1]!)) repeats++
  if (repeats / (a.length - 1) < 0.5) return []
  const out: PriceChange[] = []
  let level = a[0]!
  let seen = 1
  for (let i = 1; i < a.length; i++) {
    const v = a[i]!
    if (same(v, level)) {
      seen++
      continue
    }
    const next = a[i + 1]
    if (next === undefined || !same(next, v)) continue // a one-off: the price did not change
    if (seen >= 2) out.push({ date: payments[i]!.date, from: level, to: v })
    level = v
    seen = 1
  }
  return out
}

export interface DetectOptions {
  /** Keys the owner confirmed: built even when the thresholds would drop them. */
  confirmed?: ReadonlySet<string>
  /** Newest date of the imported data (any transaction): "gone" is judged against min(today, this). */
  dataEnd?: string
}

/**
 * Recurring payments among `spend` (already filtered by spendTx), as of
 * `today` ('YYYY-MM-DD'), biggest cost per year first.
 */
export function detectRecurring(
  spend: readonly MoneyTransaction[],
  today: string,
  opts: DetectOptions = {},
): Recurring[] {
  const groups = new Map<string, MoneyTransaction[]>()
  for (const t of spend) {
    const key = normalizeTitle(t.title)
    if (!key) continue
    const g = groups.get(key)
    if (g) g.push(t)
    else groups.set(key, [t])
  }
  const dataEnd = opts.dataEnd ?? spend.reduce((m, t) => (t.date > m ? t.date : m), '')
  const ref = dataEnd && dataEnd < today ? dataEnd : today
  const newFrom = monthIdx(today) - NEW_MONTHS
  const out: Recurring[] = []
  for (const [key, list] of groups) {
    const tx = [...list].sort(byDate)
    const confirmed = opts.confirmed?.has(key) ?? false
    const found = qualify(tx)
    if (!found && !confirmed) continue
    const cadence = found ?? nearestCadence(gaps(tx)).cadence
    const payments = tx.map((t) => ({ date: t.date, amount: -t.amount }))
    const amount = median(payments.slice(-3).map((p) => p.amount))
    const first = tx[0]!.date
    const last = tx[tx.length - 1]!.date
    const next = nextPayment(
      tx.map((t) => t.date),
      cadence,
    )
    const status: RecurringStatus =
      dayNum(ref) > dayNum(next) + GRACE_DAYS[cadence] ? 'sparito' : monthIdx(first) >= newFrom ? 'nuovo' : 'attivo'
    out.push({
      key,
      name: mostCommon(tx.map((t) => t.title.trim())),
      category: mostCommon(tx.map((t) => t.category)),
      cadence,
      amount,
      perYear: amount * PER_YEAR[cadence],
      changes: priceChanges(payments),
      status,
      first,
      last,
      next,
      forced: !found,
      tx: tx.reverse(),
    })
  }
  return out.sort((a, b) => b.perYear - a.perYear || a.key.localeCompare(b.key))
}

const gaps = (tx: readonly MoneyTransaction[]) => tx.slice(1).map((t, i) => dayNum(t.date) - dayNum(tx[i]!.date))

/** The cadence of a group (sorted oldest first) when it qualifies, else null. */
function qualify(tx: readonly MoneyTransaction[]): Cadence | null {
  if (tx.length < 2) return null
  const g = gaps(tx)
  const { cadence, within } = nearestCadence(g)
  if (!within) return null
  const regular = g.filter((d) => Math.abs(d - CADENCE_DAYS[cadence]) <= GAP_TOLERANCE[cadence]).length
  const months = new Set(tx.map((t) => t.date.slice(0, 7))).size
  // Paid by hand, the day drifts: a monthly one may instead be paid in most months of its span.
  const span = monthIdx(tx[tx.length - 1]!.date) - monthIdx(tx[0]!.date) + 1
  const covered = cadence === 'monthly' && months / span >= MIN_MONTH_COVERAGE
  if (regular / g.length < MIN_REGULAR_SHARE && !covered) return null
  if (tx.length / months > MAX_PER_MONTH) return null
  if (cadence === 'yearly') {
    if (new Set(tx.map((t) => t.date.slice(0, 4))).size < MIN_YEARS) return null
  } else if (months < MIN_MONTHS) return null
  if (similarShare(tx.map((t) => -t.amount)) < MIN_SIMILAR_SHARE) return null
  return cadence
}

// --- The owner's choices ------------------------------------------------------------

/** Longest key: a normalized title is never longer than its title (MAX_TX_TITLE_LENGTH). */
export const MAX_RECURRING_KEY_LENGTH = 200

export const isRecurringPick = (v: unknown): v is MoneyRecurringPick => v === 'confirmed' || v === 'hidden'
export const isRecurringKey = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= MAX_RECURRING_KEY_LENGTH && normalizeTitle(v) === v

/** The confirmed keys, for detectRecurring. */
export const confirmedKeys = (choices: readonly MoneyRecurringChoice[]) =>
  new Set(choices.filter((c) => c.choice === 'confirmed').map((c) => c.id))

export interface RecurringRow extends Recurring {
  confirmed: boolean
  hidden: boolean
}

export interface RecurringSections {
  active: RecurringRow[]
  fresh: RecurringRow[]
  gone: RecurringRow[]
  /** Spariti last paid more than OLD_GONE_MONTHS months ago (only when `today` is given). */
  oldGone: RecurringRow[]
  hidden: RecurringRow[]
  /** Cost per year of the active and new ones that are not hidden, cents. */
  perYear: number
}

/**
 * Split the candidates by status, hidden ones apart whatever their status.
 * Attivi and Nuovi keep the detector's order (cost per year); Spariti and
 * Nascosti put the latest paid first. With `today`, a sparito last paid more
 * than OLD_GONE_MONTHS months before today's month goes to oldGone (MO30).
 */
export function recurringSections(
  items: readonly Recurring[],
  choices: readonly MoneyRecurringChoice[],
  today?: string,
): RecurringSections {
  const pick = new Map(choices.map((c) => [c.id, c.choice]))
  const out: RecurringSections = { active: [], fresh: [], gone: [], oldGone: [], hidden: [], perYear: 0 }
  const oldBefore = today ? monthIdx(today) - OLD_GONE_MONTHS : -Infinity
  for (const r of items) {
    const row: RecurringRow = { ...r, confirmed: pick.get(r.key) === 'confirmed', hidden: pick.get(r.key) === 'hidden' }
    if (row.hidden) out.hidden.push(row)
    else if (r.status === 'sparito') (monthIdx(r.last) < oldBefore ? out.oldGone : out.gone).push(row)
    else {
      ;(r.status === 'nuovo' ? out.fresh : out.active).push(row)
      out.perYear += r.perYear
    }
  }
  const latest = (a: RecurringRow, b: RecurringRow) => b.last.localeCompare(a.last) || a.key.localeCompare(b.key)
  out.gone.sort(latest)
  out.oldGone.sort(latest)
  out.hidden.sort(latest)
  return out
}

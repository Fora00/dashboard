import type { MoneyTransaction } from '../../lib/db'
import { monthsBetween } from './linkChunks.ts'
import { txContentKey, txMonth, txRows, type TxLine } from './txCsv.ts'
import type { TxPayload } from './txLink.ts'

// Soldi transactions (MO20) import preview and write plan. Pure: compares a
// link payload with the transactions on the device and says, per month of the
// payload's range, what an import would do. Same rules as balancesDiff.ts: the
// CSV is the source of truth, every month in from..to is replaced wholesale,
// months outside the range are never touched, and re-importing the same
// payload plans nothing (idempotent).
//
// Two counts on purpose. The WRITES go by id (`${month}:${n}`): one
// transaction added early in a month shifts every n after it, so many rows
// are rewritten. The PREVIEW counts by content, so that same case reads
// "1 nuova", not "1 nuova, 30 cambiate": rows identical on both sides are
// unchanged; of the rest, a pair with the same day, account and title is one
// changed transaction; what is left is new or removed.

export type TxMonthStatus = 'added' | 'changed' | 'unchanged' | 'removed'

export interface TxMonthDiff {
  month: string
  status: TxMonthStatus
  /** Transactions that month, before and after. */
  before: number
  after: number
  /** By content (see above). */
  added: number
  changed: number
  removed: number
}

export interface TxImportPlan {
  from: string
  to: string
  /** Only months with rows before or after; empty months on both sides are left out. */
  months: TxMonthDiff[]
  upserts: MoneyTransaction[]
  deletes: string[]
}

const looseKey = (l: TxLine) => [l.date, l.account, l.title].join('\u0000')

/** Content-based counts for one month (see the header). */
export function txMonthCounts(
  before: readonly TxLine[],
  after: readonly TxLine[],
): { added: number; changed: number; removed: number } {
  const left = new Map<string, TxLine[]>()
  for (const l of before) {
    const k = txContentKey(l)
    left.set(k, [...(left.get(k) ?? []), l])
  }
  const newOnes: TxLine[] = []
  for (const l of after) {
    const same = left.get(txContentKey(l))
    if (same && same.length > 0) same.pop()
    else newOnes.push(l)
  }
  const gone = new Map<string, number>()
  for (const list of left.values()) for (const l of list) gone.set(looseKey(l), (gone.get(looseKey(l)) ?? 0) + 1)
  let changed = 0
  let added = 0
  for (const l of newOnes) {
    const n = gone.get(looseKey(l)) ?? 0
    if (n > 0) {
      gone.set(looseKey(l), n - 1)
      changed++
    } else added++
  }
  const removed = [...gone.values()].reduce((a, n) => a + n, 0)
  return { added, changed, removed }
}

const same = (a: MoneyTransaction, b: MoneyTransaction) => a.month === b.month && txContentKey(a) === txContentKey(b)

/** Plan an import. `now` stamps the rows that change (last-writer-wins). Never writes. */
export function planTxImport(payload: TxPayload, existing: readonly MoneyTransaction[], now: number): TxImportPlan {
  const { from, to } = payload
  const stored = existing.filter((r) => r.month >= from && r.month <= to)
  const storedById = new Map(stored.map((r) => [r.id, r]))
  const incoming = txRows(payload.lines, now)
  const incomingIds = new Set(incoming.map((r) => r.id))
  const upserts = incoming.filter((r) => {
    const old = storedById.get(r.id)
    return !old || !same(old, r)
  })
  const deletes = stored.filter((r) => !incomingIds.has(r.id)).map((r) => r.id)

  const months: TxMonthDiff[] = []
  for (const month of monthsBetween(from, to)) {
    const b = stored.filter((r) => r.month === month)
    const a = payload.lines.filter((l) => txMonth(l) === month)
    if (b.length === 0 && a.length === 0) continue
    const c = txMonthCounts(b, a)
    const status: TxMonthStatus =
      b.length === 0
        ? 'added'
        : a.length === 0
          ? 'removed'
          : c.added + c.changed + c.removed > 0
            ? 'changed'
            : 'unchanged'
    months.push({ month, status, before: b.length, after: a.length, ...c })
  }
  return { from, to, months, upserts, deletes }
}

/** The plan's totals by content, for the summary line. */
export function txPlanTotals(plan: TxImportPlan): { added: number; changed: number; removed: number } {
  return plan.months.reduce(
    (t, m) => ({ added: t.added + m.added, changed: t.changed + m.changed, removed: t.removed + m.removed }),
    { added: 0, changed: 0, removed: 0 },
  )
}

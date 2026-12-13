import type { MoneyTransaction } from '../../lib/db'
import { MAX_ABS_CENTS, MAX_CATEGORY_LENGTH, parseCents, splitCsv } from './moneyCsv.ts'
import { MAX_ACCOUNT_LENGTH } from './balancesCsv.ts'

// Soldi single transactions (MO20): the CSV written by
// ~/life/_sync/money-transactions.py at every GreenBooks sync
// (~/life/money/data/transactions.csv), parsed and validated. Pure: no React,
// no Dexie, loadable by plain node (scripts/life-money-tx-link.ts uses it).
//
// Header: date,account,category,title,note,amount
//   date      YYYY-MM-DD (a real calendar day)
//   account   GreenBooks account (the export file name), trimmed, not empty
//   category  GreenBooks category, trimmed, not empty (transfers never come)
//   title     free text, trimmed, may be empty
//   note      free text (GreenBooks "Note"), trimmed, may be empty
//   amount    signed euros with at most 2 decimals (+ in, - out)
// Amounts become integer cents (string arithmetic, no float rounding).
// Invalid rows are reported, never clipped or skipped. Two identical rows are
// fine: the same coffee twice on one day is two transactions.

export const TX_HEADER = ['date', 'account', 'category', 'title', 'note', 'amount'] as const
/** Longest title / note. MUST match the CHECKs in 20261213120000_money_transactions.sql. */
export const MAX_TX_TITLE_LENGTH = 200
export const MAX_TX_NOTE_LENGTH = 500
/** Transactions per month: a sanity cap well above any real month (also bounds the id's n). */
export const MAX_TX_PER_MONTH = 2000

/** One transaction (amount in cents); the month is date's first 7 characters. */
export interface TxLine {
  date: string
  account: string
  category: string
  title: string
  note: string
  amount: number
}

export type TxParseResult = { ok: true; lines: TxLine[] } | { ok: false; errors: string[] }

const DATE_RE = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

/** A real YYYY-MM-DD day (no 2026-02-30). */
export function isDayKey(v: unknown): v is string {
  if (typeof v !== 'string') return false
  const m = DATE_RE.exec(v)
  if (!m) return false
  const last = new Date(Number(m[1]), Number(m[2]), 0).getDate()
  return Number(m[3]) <= last
}

export const txMonth = (l: { date: string }): string => l.date.slice(0, 7)

/** Validate one already-split line (shared by the CSV and the link payload). */
export function validateTxLine(
  raw: { date: unknown; account: unknown; category: unknown; title: unknown; note: unknown; amount: unknown },
  p: string,
  err: (m: string) => void,
): TxLine | null {
  let ok = true
  const bad = (m: string) => {
    err(`${p}: ${m}`)
    ok = false
  }
  if (!isDayKey(raw.date)) bad(`date "${String(raw.date)}" must be YYYY-MM-DD`)
  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : null)
  const account = text(raw.account) ?? ''
  if (!account) bad('account is empty')
  else if (account.length > MAX_ACCOUNT_LENGTH)
    bad(`account is too long (${account.length} characters, max ${MAX_ACCOUNT_LENGTH})`)
  const category = text(raw.category) ?? ''
  if (!category) bad('category is empty')
  else if (category.length > MAX_CATEGORY_LENGTH)
    bad(`category is too long (${category.length} characters, max ${MAX_CATEGORY_LENGTH})`)
  const title = text(raw.title)
  if (title === null) bad('title must be text')
  else if (title.length > MAX_TX_TITLE_LENGTH)
    bad(`title is too long (${title.length} characters, max ${MAX_TX_TITLE_LENGTH})`)
  const note = text(raw.note)
  if (note === null) bad('note must be text')
  else if (note.length > MAX_TX_NOTE_LENGTH)
    bad(`note is too long (${note.length} characters, max ${MAX_TX_NOTE_LENGTH})`)
  const amount = typeof raw.amount === 'number' ? raw.amount : null
  if (amount === null || !Number.isSafeInteger(amount) || Math.abs(amount) > MAX_ABS_CENTS)
    bad(`amount "${String(raw.amount)}" must be euros with at most 2 decimals`)
  if (!ok) return null
  return { date: raw.date as string, account, category, title: title!, note: note!, amount: amount! }
}

/** The per-month cap over validated lines. */
export function checkTxLines(lines: readonly TxLine[], err: (m: string) => void): void {
  const perMonth = new Map<string, number>()
  for (const l of lines) perMonth.set(txMonth(l), (perMonth.get(txMonth(l)) ?? 0) + 1)
  for (const [m, n] of perMonth) if (n > MAX_TX_PER_MONTH) err(`${m} has ${n} transactions (max ${MAX_TX_PER_MONTH})`)
}

/** Parse transactions.csv. Lines come back in txOrder. */
export function parseTxCsv(text: string): TxParseResult {
  const rows = splitCsv(text.replace(/^﻿/, ''))
  const header = rows[0]?.map((h) => h.trim())
  if (!header || header.join(',') !== TX_HEADER.join(','))
    return { ok: false, errors: [`The first line must be: ${TX_HEADER.join(',')}`] }
  if (rows.length < 2) return { ok: false, errors: ['The CSV has no rows'] }
  const errors: string[] = []
  const err = (m: string) => errors.push(m)
  const lines: TxLine[] = []
  rows.slice(1).forEach((cells, i) => {
    const p = `line ${i + 2}`
    if (cells.length !== TX_HEADER.length) {
      err(`${p}: ${cells.length} columns, expected ${TX_HEADER.length}`)
      return
    }
    const [date, account, category, title, note, amount] = cells as [string, string, string, string, string, string]
    const line = validateTxLine(
      { date: date.trim(), account, category, title, note, amount: parseCents(amount) ?? amount },
      p,
      err,
    )
    if (line) lines.push(line)
  })
  if (errors.length === 0) checkTxLines(lines, err)
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, lines: sortTxLines(lines) }
}

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * The stable order every side agrees on (the id's n): date, account, title,
 * amount, then category and note so that even look-alike rows always land in
 * the same place. Plain code-unit comparison, never the locale.
 */
export function compareTx(a: TxLine, b: TxLine): number {
  return (
    cmp(a.date, b.date) ||
    cmp(a.account, b.account) ||
    cmp(a.title, b.title) ||
    a.amount - b.amount ||
    cmp(a.category, b.category) ||
    cmp(a.note, b.note)
  )
}

export function sortTxLines<T extends TxLine>(lines: T[]): T[] {
  return lines.sort(compareTx)
}

/** `${month}:${n}`, n = 1-based position in the month. */
export const txId = (month: string, n: number): string => `${month}:${n}`

/** The rows to store for `lines` (any order): each month numbered 1.. in compareTx order. */
export function txRows(lines: readonly TxLine[], updatedAt: number): MoneyTransaction[] {
  const sorted = sortTxLines([...lines])
  const n = new Map<string, number>()
  return sorted.map((l) => {
    const month = txMonth(l)
    const k = (n.get(month) ?? 0) + 1
    n.set(month, k)
    return { id: txId(month, k), month, ...l, updatedAt }
  })
}

/** Everything but the id and the stamp: what makes two rows the same transaction. */
export const txContentKey = (l: TxLine): string =>
  [l.date, l.account, l.category, l.title, l.note, String(l.amount)].join('\u0000')

// --- What changed since the last link (MO16's --changed, for transactions) ----

function byMonth(lines: readonly TxLine[]): Map<string, string> {
  const m = new Map<string, string[]>()
  for (const l of lines) {
    const list = m.get(txMonth(l)) ?? []
    list.push(txContentKey(l))
    m.set(txMonth(l), list)
  }
  return new Map([...m].map(([month, rows]) => [month, rows.sort().join('\n')]))
}

/** Months whose transactions differ (added, changed, or gone), oldest first. */
export function changedTxMonths(before: readonly TxLine[], after: readonly TxLine[]): string[] {
  const a = byMonth(before)
  const b = byMonth(after)
  const months = new Set([...a.keys(), ...b.keys()])
  return [...months].filter((m) => a.get(m) !== b.get(m)).sort()
}

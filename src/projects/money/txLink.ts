import {
  BALANCES_ELSEWHERE,
  MONTH_LINK_MAX_PARAM,
  TOTALS_ELSEWHERE,
  monthLink,
  type MonthPayload,
  type MonthPayloadResult,
} from './monthLink.ts'
import { checkTxLines, sortTxLines, txMonth, validateTxLine, type TxLine } from './txCsv.ts'

// Soldi transactions import link (MO20): scripts/life-money-tx-link.ts parses
// transactions.csv and prints `#/soldi/transazioni/import?d=…`; that page
// decodes it, previews it against the device and writes only on a tap.
// Transport: monthLink.ts. A history too long for one link is split by whole
// months (transactions are many more rows than totals), oldest first.
//
// Rows: [date, account, category, title, note, amountCents]

export type TxPayload = MonthPayload<TxLine>
export type TxPayloadResult = MonthPayloadResult<TxLine>
export const TX_LINK_MAX_PARAM = MONTH_LINK_MAX_PARAM

const codec = monthLink<TxLine>({
  version: 'tx-1',
  route: '/soldi/transazioni/import',
  refuse: { 1: TOTALS_ELSEWHERE, 'balances-1': BALANCES_ELSEWHERE },
  toRow: (l) => [l.date, l.account, l.category, l.title, l.note, l.amount],
  lengths: [6],
  columns: 'date, account, category, title, note, amount',
  readRow: ([date, account, category, title, note, amount], at, err) =>
    validateTxLine({ date, account, category, title, note, amount }, at, err),
  monthOf: txMonth,
  dateOf: (l) => l.date,
  check: checkTxLines,
  sort: sortTxLines,
  split: 'months',
})

export const encodeTxParam = codec.encode
export const encodeTxLink = codec.link
export const parseTxPayloadJson = codec.parse
export const decodeTxParam = codec.decode
export const chunkTxPayloads = codec.chunk

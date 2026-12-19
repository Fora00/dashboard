import { checkBalanceLines, sortBalanceLines, validateBalanceLine, type BalanceLine } from './balancesCsv.ts'
import {
  MONTH_LINK_MAX_PARAM,
  TOTALS_ELSEWHERE,
  monthLink,
  type MonthPayload,
  type MonthPayloadResult,
} from './monthLink.ts'

// Soldi Patrimonio import link (MO17): scripts/life-money-balances-link.ts
// parses account-balances.csv and prints `#/soldi/patrimonio/import?d=…`;
// that page decodes it, previews it against the device and writes only on a
// tap. Transport and splitting (by whole years): monthLink.ts.
//
// Rows: [month, account, group, balanceCents]

export type BalancesPayload = MonthPayload<BalanceLine>
export type BalancesPayloadResult = MonthPayloadResult<BalanceLine>
export const BALANCES_LINK_MAX_PARAM = MONTH_LINK_MAX_PARAM

const codec = monthLink<BalanceLine>({
  version: 'balances-1',
  route: '/soldi/patrimonio/import',
  refuse: { 1: TOTALS_ELSEWHERE },
  toRow: (l) => [l.month, l.account, l.group, l.balance],
  lengths: [4],
  columns: 'month, account, group, balance',
  readRow: ([month, account, group, balance], at, err) =>
    validateBalanceLine({ month, account, group, balance }, at, err),
  monthOf: (l) => l.month,
  check: checkBalanceLines,
  sort: sortBalanceLines,
  split: 'years',
})

export const encodeBalancesParam = codec.encode
export const encodeBalancesLink = codec.link
export const parseBalancesPayloadJson = codec.parse
export const decodeBalancesParam = codec.decode
export const chunkBalancesPayloads = codec.chunk

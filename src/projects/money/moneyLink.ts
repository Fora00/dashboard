import { checkLines, sortLines, validateLine, type MoneyLine } from './moneyCsv.ts'
import { isMoneyUber, MAX_EMOJI_LENGTH, MAX_MACRO_LENGTH } from './moneyGroups.ts'
import { MONTH_LINK_MAX_PARAM, monthLink, type MonthPayload, type MonthPayloadResult } from './monthLink.ts'

// Soldi import link: scripts/life-money-link.ts parses monthly-totals.csv and
// prints `#/soldi/import?d=…`; /soldi/import decodes it, previews it against
// the device and writes only on a tap. Transport and splitting: monthLink.ts
// (years of totals usually fit one link; otherwise one link per whole years).
//
// Rows: [month, category, kind, amountCents, budgetCents | null, macro | null, uber | null, emoji | null]
// (12/12/2026: macro and uber added, from the map in ~/life; rows of 5 from
// older links are still accepted and import with no group. 19/12/2026: the
// GreenBooks emoji added as the 8th; rows of 7 are accepted too.)

export type MoneyPayload = MonthPayload<MoneyLine>
export type PayloadResult = MonthPayloadResult<MoneyLine>
export const MONEY_LINK_MAX_PARAM = MONTH_LINK_MAX_PARAM

/** A short trimmed text or null; undefined when it is neither. */
function shortText(v: unknown, max: number): string | null | undefined {
  if (v === null) return null
  const t = typeof v === 'string' ? v.trim() : ''
  return t && t.length <= max ? t : undefined
}

const codec = monthLink<MoneyLine>({
  version: 1,
  route: '/soldi/import',
  // Rows carry the groups only when the line has them (the script always attaches them).
  toRow: (l) => {
    const base = [l.month, l.category, l.kind, l.amount, l.budget]
    if (l.macro === undefined) return base
    const grouped = [...base, l.macro, l.uber ?? null]
    return l.emoji === undefined ? grouped : [...grouped, l.emoji]
  },
  lengths: [5, 7, 8],
  columns: 'month, category, kind, amount, budget, macro, uber, emoji',
  readRow: (r, at, err) => {
    const [month, category, kind, amount, budget, rawMacro = null, uber = null, rawEmoji = null] = r
    const line = validateLine({ month, category, kind, amount, budget }, at, err)
    if (!line) return null
    const macro = shortText(rawMacro, MAX_MACRO_LENGTH)
    if (macro === undefined) {
      err(`${at}: macro must be a short text or null`)
      return null
    }
    if (uber !== null && !isMoneyUber(uber)) {
      err(`${at}: uber ${JSON.stringify(uber)} must be need, want, debiti, gestioni or null`)
      return null
    }
    const emoji = shortText(rawEmoji, MAX_EMOJI_LENGTH)
    if (emoji === undefined) {
      err(`${at}: emoji must be one emoji or null`)
      return null
    }
    if (r.length === 8) line.emoji = emoji
    if (r.length >= 7) {
      line.macro = macro
      line.uber = uber
    }
    return line
  },
  monthOf: (l) => l.month,
  check: checkLines,
  sort: sortLines,
  split: 'years',
})

export const encodeMoneyParam = codec.encode
export const encodeMoneyLink = codec.link
export const parseMoneyPayloadJson = codec.parse
export const decodeMoneyParam = codec.decode
export const chunkPayloads = codec.chunk

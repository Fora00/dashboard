import { fromBase64Url, toBase64Url } from '../../lib/base64url.ts'
import { LIFE_IMPORT_BASE } from '../life/model/importLink.ts'
import { isMonthKey } from './moneyCsv.ts'
import { MONEY_LINK_MAX_PARAM, monthsBetween } from './moneyLink.ts'
import { checkTxLines, sortTxLines, txMonth, validateTxLine, type TxLine } from './txCsv.ts'

// Soldi transactions import link (MO20): scripts/life-money-tx-link.ts parses
// transactions.csv and prints
// `#/soldi/transazioni/import?d=<base64url(deflate-raw(UTF-8 JSON))>`;
// /soldi/transazioni/import decodes it, previews it against the device and
// writes only on a tap. Same transport as the monthly-totals link
// (moneyLink.ts) and the balances link (balancesLink.ts), with its own format
// tag: the other links are refused here, and this one by their pages.
//
// Each payload carries the month range it covers (`from`..`to`): importing it
// replaces exactly those months, so a transaction deleted in GreenBooks
// disappears from the mirror too. A history too long for one link is split by
// whole months (transactions are many more rows than totals), oldest first.
//
// Wire JSON: { v: 'tx-1', from: 'YYYY-MM', to: 'YYYY-MM',
//              rows: [[date, account, category, title, note, amountCents], ...] }
// Pure apart from CompressionStream/DecompressionStream (browsers and node 22+).

export const TX_LINK_VERSION = 'tx-1'

export interface TxPayload {
  from: string
  to: string
  lines: TxLine[]
}

/** Longest `d` the import screen accepts (and the script prints), same as the totals link. */
export const TX_LINK_MAX_PARAM = MONEY_LINK_MAX_PARAM
/** Uncompressed JSON cap, so a crafted link can't inflate into something huge. */
const MAX_JSON_CHARS = 2_000_000

type WireRow = [string, string, string, string, string, number]

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export function txPayloadJson(p: TxPayload): string {
  const rows: WireRow[] = p.lines.map((l) => [l.date, l.account, l.category, l.title, l.note, l.amount])
  return JSON.stringify({ v: TX_LINK_VERSION, from: p.from, to: p.to, rows })
}

/** The `d` parameter for a payload. */
export async function encodeTxParam(p: TxPayload): Promise<string> {
  const z = await pipe(new TextEncoder().encode(txPayloadJson(p)), new CompressionStream('deflate-raw'))
  return toBase64Url(z)
}

/** `${base}#/soldi/transazioni/import?d=…`. */
export async function encodeTxLink(p: TxPayload, base: string = LIFE_IMPORT_BASE): Promise<string> {
  return `${base}#/soldi/transazioni/import?d=${await encodeTxParam(p)}`
}

export type TxPayloadResult = { ok: true; payload: TxPayload } | { ok: false; errors: string[] }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Validate the payload JSON (the link's content). Never trusts the script: every row is re-checked. */
export function parseTxPayloadJson(text: string): TxPayloadResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The import link is damaged (not JSON)'] }
  }
  if (isObj(raw) && raw.v === 1)
    return { ok: false, errors: ['This is a monthly-totals link: open it on /soldi/import, not here'] }
  if (isObj(raw) && raw.v === 'balances-1')
    return { ok: false, errors: ['This is a balances link: open it on /soldi/patrimonio/import, not here'] }
  if (!isObj(raw) || raw.v !== TX_LINK_VERSION)
    return { ok: false, errors: [`Unknown import link format (expected v ${TX_LINK_VERSION})`] }
  const errors: string[] = []
  const err = (m: string) => errors.push(m)
  const { from, to } = raw
  if (!isMonthKey(from)) err('from must be YYYY-MM')
  if (!isMonthKey(to)) err('to must be YYYY-MM')
  const range = isMonthKey(from) && isMonthKey(to)
  if (range && to < from) err(`to (${to}) is before from (${from})`)
  const lines: TxLine[] = []
  if (!Array.isArray(raw.rows)) err('rows must be an array')
  else
    raw.rows.forEach((r, i) => {
      if (!Array.isArray(r) || r.length !== 6) {
        err(`rows[${i}] must be [date, account, category, title, note, amount]`)
        return
      }
      const [date, account, category, title, note, amount] = r as unknown[]
      const line = validateTxLine({ date, account, category, title, note, amount }, `rows[${i}]`, err)
      if (!line) return
      const m = txMonth(line)
      if (range && (m < from || m > to)) err(`rows[${i}]: ${line.date} is outside ${from}..${to}`)
      lines.push(line)
    })
  if (errors.length === 0) checkTxLines(lines, err)
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, payload: { from: from as string, to: to as string, lines: sortTxLines(lines) } }
}

/** Decode a `d` parameter back to a validated payload. Never writes anything. */
export async function decodeTxParam(d: string): Promise<TxPayloadResult> {
  const bytes = fromBase64Url(d.trim())
  if (!bytes) return { ok: false, errors: ['The import link is damaged (not base64url)'] }
  if (typeof DecompressionStream === 'undefined')
    return { ok: false, errors: ['This browser cannot open compressed links (needs iOS 16.4 or later)'] }
  let text: string
  try {
    const raw = await pipe(bytes, new DecompressionStream('deflate-raw'))
    if (raw.length > MAX_JSON_CHARS) return { ok: false, errors: ['The import link is too large once unpacked'] }
    text = new TextDecoder('utf-8', { fatal: true }).decode(raw)
  } catch {
    return { ok: false, errors: ['The import link is damaged (cannot unpack it)'] }
  }
  return parseTxPayloadJson(text)
}

/**
 * The payloads to print for `lines`, from `since` (default: the first month)
 * to the last month. One payload when it fits in `maxParam`, else whole
 * months packed greedily, oldest first; ranges are contiguous (empty months
 * ride along with their neighbours), so no month falls between two links.
 * Throws when a single month alone is too large.
 */
export async function chunkTxPayloads(
  lines: readonly TxLine[],
  opts: { since?: string; maxParam?: number } = {},
): Promise<{ payload: TxPayload; param: string }[]> {
  const max = opts.maxParam ?? TX_LINK_MAX_PARAM
  const chosen = sortTxLines(lines.filter((l) => !opts.since || txMonth(l) >= opts.since))
  if (chosen.length === 0) throw new Error(opts.since ? `No rows from ${opts.since} on` : 'No rows')
  const from = opts.since ?? txMonth(chosen[0]!)
  const to = txMonth(chosen[chosen.length - 1]!)
  const make = async (f: string, t: string) => {
    const payload: TxPayload = {
      from: f,
      to: t,
      lines: chosen.filter((l) => txMonth(l) >= f && txMonth(l) <= t),
    }
    return { payload, param: await encodeTxParam(payload) }
  }
  const whole = await make(from, to)
  if (whole.param.length <= max) return [whole]

  const months = monthsBetween(from, to)
  const out: { payload: TxPayload; param: string }[] = []
  let start = 0
  while (start < months.length) {
    let best = await make(months[start]!, months[start]!)
    if (best.param.length > max)
      throw new Error(`${months[start]} alone is too large for a link (${best.param.length} characters, max ${max})`)
    let end = start
    while (end + 1 < months.length) {
      const next = await make(months[start]!, months[end + 1]!)
      if (next.param.length > max) break
      best = next
      end++
    }
    out.push(best)
    start = end + 1
  }
  return out
}

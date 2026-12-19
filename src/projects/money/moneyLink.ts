import { fromBase64Url, toBase64Url } from '../../lib/base64url.ts'
import { LIFE_IMPORT_BASE } from '../life/model/importLink.ts'
import { checkLines, isMonthKey, sortLines, validateLine, type MoneyLine } from './moneyCsv.ts'
import { isMoneyUber, MAX_EMOJI_LENGTH, MAX_MACRO_LENGTH } from './moneyGroups.ts'
import { chunkMonthRange, monthsBetween, yearUnits } from './linkChunks.ts'

// Soldi import link: scripts/life-money-link.ts parses monthly-totals.csv and
// prints `#/soldi/import?d=<base64url(deflate-raw(UTF-8 JSON))>`; /soldi/import
// decodes it, previews it against the device and writes only on a tap.
//
// Compressed because the CSV repeats category names: years of monthly totals
// deflate to a fraction of their size, so a whole history usually fits one
// link. When a payload
// is still longer than MONEY_LINK_MAX_PARAM the script splits it by whole
// years, one link per chunk. Each payload carries the month range it covers
// (`from`..`to`): importing it replaces exactly those months, so a month (or a
// category) deleted in GreenBooks disappears from the mirror too.
//
// Wire JSON: { v: 1, from: 'YYYY-MM', to: 'YYYY-MM',
//              rows: [[month, category, kind, amountCents, budgetCents | null, macro | null, uber | null, emoji | null], ...] }
// (12/12/2026: macro and uber added, from the map in ~/life; rows of 5 from
// older links are still accepted and import with no group. 19/12/2026: the
// GreenBooks emoji added as the 8th; rows of 7 are accepted too.)
// Pure apart from CompressionStream/DecompressionStream (browsers and node 22+).

export interface MoneyPayload {
  from: string
  to: string
  lines: MoneyLine[]
}

/** Longest `d` the import screen accepts (and the script prints), same as the habits link. */
export const MONEY_LINK_MAX_PARAM = 20_000
/** Uncompressed JSON cap, so a crafted link can't inflate into something huge. */
const MAX_JSON_CHARS = 2_000_000

type WireRow =
  | [string, string, string, number, number | null]
  | [string, string, string, number, number | null, string | null, string | null]
  | [string, string, string, number, number | null, string | null, string | null, string | null]

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export function payloadJson(p: MoneyPayload): string {
  // Rows carry the groups only when the line has them (the script always attaches them).
  const rows: WireRow[] = p.lines.map((l) =>
    l.macro === undefined
      ? [l.month, l.category, l.kind, l.amount, l.budget]
      : l.emoji === undefined
        ? [l.month, l.category, l.kind, l.amount, l.budget, l.macro, l.uber ?? null]
        : [l.month, l.category, l.kind, l.amount, l.budget, l.macro, l.uber ?? null, l.emoji],
  )
  return JSON.stringify({ v: 1, from: p.from, to: p.to, rows })
}

/** The `d` parameter for a payload. */
export async function encodeMoneyParam(p: MoneyPayload): Promise<string> {
  const z = await pipe(new TextEncoder().encode(payloadJson(p)), new CompressionStream('deflate-raw'))
  return toBase64Url(z)
}

/** `${base}#/soldi/import?d=…`. */
export async function encodeMoneyLink(p: MoneyPayload, base: string = LIFE_IMPORT_BASE): Promise<string> {
  return `${base}#/soldi/import?d=${await encodeMoneyParam(p)}`
}

export type PayloadResult = { ok: true; payload: MoneyPayload } | { ok: false; errors: string[] }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Validate the payload JSON (the link's content). Never trusts the script: every row is re-checked. */
export function parseMoneyPayloadJson(text: string): PayloadResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The import link is damaged (not JSON)'] }
  }
  if (!isObj(raw) || raw.v !== 1) return { ok: false, errors: ['Unknown import link format (expected v 1)'] }
  const errors: string[] = []
  const err = (m: string) => errors.push(m)
  if (!isMonthKey(raw.from)) err('from must be YYYY-MM')
  if (!isMonthKey(raw.to)) err('to must be YYYY-MM')
  if (isMonthKey(raw.from) && isMonthKey(raw.to) && raw.to < raw.from)
    err(`to (${raw.to}) is before from (${raw.from})`)
  const lines: MoneyLine[] = []
  if (!Array.isArray(raw.rows)) err('rows must be an array')
  else
    raw.rows.forEach((r, i) => {
      if (!Array.isArray(r) || (r.length !== 5 && r.length !== 7 && r.length !== 8)) {
        err(`rows[${i}] must be [month, category, kind, amount, budget, macro, uber, emoji]`)
        return
      }
      const [month, category, kind, amount, budget, macro = null, uber = null, emoji = null] = r as unknown[]
      const line = validateLine({ month, category, kind, amount, budget }, `rows[${i}]`, err)
      if (!line) return
      if (macro !== null && (typeof macro !== 'string' || !macro.trim() || macro.trim().length > MAX_MACRO_LENGTH)) {
        err(`rows[${i}]: macro must be a short text or null`)
        return
      }
      if (uber !== null && !isMoneyUber(uber)) {
        err(`rows[${i}]: uber ${JSON.stringify(uber)} must be need, want, debiti, gestioni or null`)
        return
      }
      if (emoji !== null && (typeof emoji !== 'string' || !emoji.trim() || emoji.trim().length > MAX_EMOJI_LENGTH)) {
        err(`rows[${i}]: emoji must be one emoji or null`)
        return
      }
      if (r.length === 8) line.emoji = emoji === null ? null : (emoji as string).trim()
      if (r.length >= 7) {
        line.macro = macro === null ? null : (macro as string).trim()
        line.uber = uber
      }
      if (isMonthKey(raw.from) && isMonthKey(raw.to) && (line.month < raw.from || line.month > raw.to))
        err(`rows[${i}]: ${line.month} is outside ${raw.from}..${raw.to}`)
      lines.push(line)
    })
  if (errors.length === 0) checkLines(lines, err)
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, payload: { from: raw.from as string, to: raw.to as string, lines: sortLines(lines) } }
}

/** Decode a `d` parameter back to a validated payload. Never writes anything. */
export async function decodeMoneyParam(d: string): Promise<PayloadResult> {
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
  return parseMoneyPayloadJson(text)
}

// --- Choosing what to send ----------------------------------------------------

export { monthsBetween }

/**
 * The payloads to print for `lines` (sorted), from `since` (default: the first
 * month) to the last month. One payload when it fits in `maxParam`, else whole
 * years packed greedily, oldest first; ranges are contiguous and year-aligned
 * (clipped to the overall range), so no month falls between two links
 * (linkChunks.ts chunkMonthRange). Throws when a single year alone is too large.
 */
export async function chunkPayloads(
  lines: readonly MoneyLine[],
  opts: { since?: string; maxParam?: number } = {},
): Promise<{ payload: MoneyPayload; param: string }[]> {
  const max = opts.maxParam ?? MONEY_LINK_MAX_PARAM
  const chosen = lines.filter((l) => !opts.since || l.month >= opts.since)
  if (chosen.length === 0) throw new Error(opts.since ? `No rows from ${opts.since} on` : 'No rows')
  const from = opts.since ?? chosen[0]!.month
  const to = chosen[chosen.length - 1]!.month
  const make = async (f: string, t: string) => {
    const payload: MoneyPayload = { from: f, to: t, lines: chosen.filter((l) => l.month >= f && l.month <= t) }
    return { payload, param: await encodeMoneyParam(payload) }
  }
  return chunkMonthRange({
    from,
    to,
    max,
    make,
    units: () =>
      yearUnits(
        chosen.map((l) => l.month),
        from,
        to,
      ),
  })
}

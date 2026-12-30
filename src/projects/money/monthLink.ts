import { deflateParam, inflateParam } from '../../lib/deflateLink.ts'
import { IMPORT_BASE } from '../../lib/importBase.ts'
import { chunkMonthRange, monthUnits, yearUnits, type Chunk } from './linkChunks.ts'
import { isMonthKey } from './moneyCsv.ts'

// The one codec of the three Soldi import links (RF4): monthly totals (moneyLink.ts), balances
// (balancesLink.ts), transactions (txLink.ts). Each of those files only says what its rows look like.
//
// Every link is `#<route>?d=<base64url(deflate-raw(UTF-8 JSON))>`, JSON { v, from, to, rows }. A payload
// covers the months `from`..`to`: importing it replaces exactly those months, so a row deleted in
// GreenBooks disappears from the mirror too. `v` is the format tag, so a link opened on the wrong page is
// refused. Links already printed must keep decoding: never change a tag, a row layout or this envelope.

/** Longest `d` the import screens accept (and the scripts print), same as the habits link. */
export const MONTH_LINK_MAX_PARAM = 20_000

export interface MonthPayload<L> {
  from: string
  to: string
  lines: L[]
}

export type MonthPayloadResult<L> = { ok: true; payload: MonthPayload<L> } | { ok: false; errors: string[] }

type Err = (message: string) => void

interface MonthLinkSpec<L> {
  version: number | string
  /** The import page, e.g. '/soldi/import'. */
  route: string
  /** Tags of the other Soldi links, with the message that sends the owner to the right page. */
  refuse?: Readonly<Record<string, string>>
  toRow: (line: L) => readonly unknown[]
  /** Accepted row lengths, and the columns as named in the error. */
  lengths: readonly number[]
  columns: string
  /** A validated line, or null after reporting why through `err`. */
  readRow: (row: readonly unknown[], at: string, err: Err) => L | null
  monthOf: (line: L) => string
  /** The line's date as written in errors (default: its month). */
  dateOf?: (line: L) => string
  /** Checks across all the lines (duplicates). */
  check: (lines: readonly L[], err: Err) => void
  sort: (lines: L[]) => L[]
  /** How a history too long for one link is split. */
  split: 'years' | 'months'
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function monthLink<L>(spec: MonthLinkSpec<L>) {
  const { version, monthOf, dateOf = monthOf } = spec

  /** The `d` parameter for a payload. */
  const encode = (p: MonthPayload<L>): Promise<string> =>
    deflateParam(JSON.stringify({ v: version, from: p.from, to: p.to, rows: p.lines.map(spec.toRow) }))

  /** `${base}#<route>?d=…`. */
  const link = async (p: MonthPayload<L>, base: string = IMPORT_BASE): Promise<string> =>
    `${base}#${spec.route}?d=${await encode(p)}`

  /** Validate the payload JSON (the link's content). Never trusts the script: every row is re-checked. */
  function parse(text: string): MonthPayloadResult<L> {
    let raw: unknown
    try {
      raw = JSON.parse(text)
    } catch {
      return { ok: false, errors: ['The import link is damaged (not JSON)'] }
    }
    if (!isObj(raw) || raw.v !== version) {
      const other = isObj(raw) ? spec.refuse?.[String(raw.v)] : undefined
      return { ok: false, errors: [other ?? `Unknown import link format (expected v ${version})`] }
    }
    const errors: string[] = []
    const err: Err = (m) => errors.push(m)
    const { from, to } = raw
    if (!isMonthKey(from)) err('from must be YYYY-MM')
    if (!isMonthKey(to)) err('to must be YYYY-MM')
    const range = isMonthKey(from) && isMonthKey(to)
    if (range && to < from) err(`to (${to}) is before from (${from})`)
    const lines: L[] = []
    if (!Array.isArray(raw.rows)) err('rows must be an array')
    else
      raw.rows.forEach((r: unknown, i) => {
        if (!Array.isArray(r) || !spec.lengths.includes(r.length)) return err(`rows[${i}] must be [${spec.columns}]`)
        const line = spec.readRow(r, `rows[${i}]`, err)
        if (!line) return
        const m = monthOf(line)
        if (range && (m < from || m > to)) err(`rows[${i}]: ${dateOf(line)} is outside ${from}..${to}`)
        lines.push(line)
      })
    if (errors.length === 0) spec.check(lines, err)
    if (errors.length > 0) return { ok: false, errors }
    return { ok: true, payload: { from: from as string, to: to as string, lines: spec.sort(lines) } }
  }

  /** Decode a `d` parameter back to a validated payload. Never writes anything. */
  async function decode(d: string): Promise<MonthPayloadResult<L>> {
    const r = await inflateParam(d)
    return r.ok ? parse(r.text) : r
  }

  /**
   * The payloads to print for `lines`, from `since` (default: the first month) to the last month. One
   * payload when it fits in `maxParam`, else whole years (or months) packed greedily, oldest first;
   * ranges are contiguous, so no month falls between two links (linkChunks.ts chunkMonthRange). Throws
   * when a single unit alone is too large. `until` (goneMonths.ts) reaches past the last month with rows:
   * those months go out empty, so the import removes them; then `since` may leave no rows at all.
   */
  async function chunk(
    lines: readonly L[],
    opts: { since?: string | undefined; until?: string | null; maxParam?: number } = {},
  ): Promise<Chunk<MonthPayload<L>>[]> {
    const { since, until, maxParam = MONTH_LINK_MAX_PARAM } = opts
    const chosen = spec.sort(lines.filter((l) => !since || monthOf(l) >= since))
    // An empty file never empties anything, whatever `until` says.
    const emptied = lines.length > 0 && since && until && since <= until
    if (chosen.length === 0 && !emptied) throw new Error(since ? `No rows from ${since} on` : 'No rows')
    const from = since ?? monthOf(chosen[0]!)
    const last = chosen.length ? monthOf(chosen[chosen.length - 1]!) : from
    const to = until && until > last ? until : last
    return chunkMonthRange({
      from,
      to,
      max: maxParam,
      make: async (f, t) => {
        const payload = { from: f, to: t, lines: chosen.filter((l) => monthOf(l) >= f && monthOf(l) <= t) }
        return { payload, param: await encode(payload) }
      },
      units: () => (spec.split === 'years' ? yearUnits([...chosen.map(monthOf), to], from, to) : monthUnits(from, to)),
    })
  }

  return { encode, link, parse, decode, chunk }
}

export const TOTALS_ELSEWHERE = 'This is a monthly-totals link: open it on /soldi/import, not here'
export const BALANCES_ELSEWHERE = 'This is a balances link: open it on /soldi/patrimonio/import, not here'

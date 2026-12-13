// One month-range chunker for the three Soldi import links (MO29): monthly
// totals (moneyLink.ts), account balances (balancesLink.ts) and single
// transactions (txLink.ts). Pure apart from the caller's async encoder.
//
// A link carries a payload covering a range of months `from..to`. When the
// whole range fits in one link it is one link; otherwise the range is split
// into units (whole years, or single months) packed greedily, oldest first,
// as many units per link as fit. Ranges stay contiguous so no month falls
// between two links.

/** The months of a payload range, inclusive. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = []
  let [y, m] = from.split('-').map(Number) as [number, number]
  for (;;) {
    const k = `${y}-${String(m).padStart(2, '0')}`
    if (k > to) return out
    out.push(k)
    m++
    if (m > 12) {
      m = 1
      y++
    }
  }
}

/** One packing unit: a month range, named in the "too large" error. */
export interface ChunkUnit {
  label: string
  from: string
  to: string
}

/** The years that have rows (`months`, sorted), each clipped to `from..to`.
 *  Years without rows are not units: the chunk before them stretches over
 *  them (see chunkMonthRange). */
export function yearUnits(months: readonly string[], from: string, to: string): ChunkUnit[] {
  return [...new Set(months.map((m) => m.slice(0, 4)))].map((y) => ({
    label: y,
    from: `${y}-01` < from ? from : `${y}-01`,
    to: `${y}-12` > to ? to : `${y}-12`,
  }))
}

/** Every month of `from..to` as its own unit (empty months included). */
export function monthUnits(from: string, to: string): ChunkUnit[] {
  return monthsBetween(from, to).map((m) => ({ label: m, from: m, to: m }))
}

export interface Chunk<P> {
  payload: P
  param: string
}

/**
 * The links for `from..to`: one when `make(from, to)` fits in `max`
 * characters, else `units` packed greedily (oldest first, each link as many
 * consecutive units as fit). A link that ends before a gap of months with no
 * unit is stretched to the month before the next link starts, so the ranges
 * stay contiguous. Throws when one unit alone is too large.
 */
export async function chunkMonthRange<P extends { from: string; to: string }>(opts: {
  from: string
  to: string
  units: () => readonly ChunkUnit[]
  max: number
  make: (from: string, to: string) => Promise<Chunk<P>>
}): Promise<Chunk<P>[]> {
  const { from, to, max, make } = opts
  const whole = await make(from, to)
  if (whole.param.length <= max) return [whole]

  const units = opts.units()
  const out: Chunk<P>[] = []
  let start = 0
  while (start < units.length) {
    let best = await make(units[start]!.from, units[start]!.to)
    if (best.param.length > max)
      throw new Error(
        `${units[start]!.label} alone is too large for a link (${best.param.length} characters, max ${max})`,
      )
    let end = start
    while (end + 1 < units.length) {
      const next = await make(units[start]!.from, units[end + 1]!.to)
      if (next.param.length > max) break
      best = next
      end++
    }
    out.push(best)
    start = end + 1
  }
  for (let i = 0; i + 1 < out.length; i++) {
    const gap = monthsBetween(out[i]!.payload.to, out[i + 1]!.payload.from)
    if (gap.length > 2) out[i] = await make(out[i]!.payload.from, gap[gap.length - 2]!)
  }
  return out
}

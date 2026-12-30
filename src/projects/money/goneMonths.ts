// Soldi (RV12): the last month deleted in GreenBooks. A CSV only lists the months that have rows, so "the last month
// is gone" and "the file was cut" look the same: it ends earlier than the file of the last link. An import link
// empties the months it covers, so it may reach past the file's last month only when the file is clearly whole:
//   - it was written to the end (isWholeCsv: every writer ends the last row with a new line);
//   - it still reaches the month in progress, so only months to come can go by themselves;
//   - no month it keeps has fewer rows than before (an account or the end of the file missing takes rows away).
// Otherwise nothing is sent and the reason is said; the owner can say it is right with --until. Pure, plain node.

/** False for a file cut in the middle of a row (or empty): its last row may be a truncated amount. */
export const isWholeCsv = (text: string): boolean => text.endsWith('\n')

export type GoneMonths =
  /** `until`: the months after the file's last one are to be emptied up to here; null = the file ends where it did. */
  { ok: true; until: string | null } | { ok: false; until: string; last: string; reason: 'short' | 'fewer-rows' }

const perMonth = (months: readonly string[]) => {
  const n = new Map<string, number>()
  for (const m of months) n.set(m, (n.get(m) ?? 0) + 1)
  return n
}

/** `before` and `after`: the month of every row, in the file of the last link and now. */
export function goneMonths(before: readonly string[], after: readonly string[], thisMonth: string): GoneMonths {
  const max = (ms: readonly string[]) => ms.reduce((m, x) => (x > m ? x : m), '')
  const until = max(before)
  const last = max(after)
  if (until <= last) return { ok: true, until: null }
  if (last < thisMonth) return { ok: false, until, last, reason: 'short' }
  const now = perMonth(after)
  for (const [m, n] of perMonth(before))
    if (m <= last && (now.get(m) ?? 0) < n) return { ok: false, until, last, reason: 'fewer-rows' }
  return { ok: true, until }
}

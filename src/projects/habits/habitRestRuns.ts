import { shiftDayKey } from './habitStats'

/** A vacation or pause as the list shows it: rest days in a row with the same reason. */
export interface RestRun {
  from: string
  to: string
  reason: string
  days: number
}

/** Runs of rest days ('skip') in a row with the same note, at least `minDays` long
 *  (a single rest day stays a calendar thing, not a pause). Sorted by start. */
export function restRuns(
  checks: readonly { day: string; status?: string | undefined; note?: string | undefined }[],
  minDays = 2,
): RestRun[] {
  const rest = checks.filter((c) => c.status === 'skip').sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  const runs: RestRun[] = []
  let cur: RestRun | null = null
  for (const c of rest) {
    const reason = c.note ?? ''
    if (cur && cur.reason === reason && shiftDayKey(cur.to, 1) === c.day) {
      cur.to = c.day
      cur.days++
    } else {
      if (cur) runs.push(cur)
      cur = { from: c.day, to: c.day, reason, days: 1 }
    }
  }
  if (cur) runs.push(cur)
  return runs.filter((r) => r.days >= minDays)
}

/** The run today falls in, else the next one ahead, else null. */
export function currentOrNextRun(runs: readonly RestRun[], today: string): { run: RestRun; now: boolean } | null {
  const now = runs.find((r) => r.from <= today && today <= r.to)
  if (now) return { run: now, now: true }
  const next = runs.find((r) => r.from > today)
  return next ? { run: next, now: false } : null
}

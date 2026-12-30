import { db, type LifeEntry, type LifeWeek } from './db'
import { sync as engine } from './lifeSync'
import { entriesTable, weeksTable } from './lifeSync.tables'
import { appendQuick, isQuickWeek, mergeWeeks, sameOrigin, type MergedPlan } from './lifeSync.weekMerge'
import { entryId } from '../projects/life/model'
import { supabase } from './sync'

// Life sync: how a week written on this device reaches the server (RV10).
//
// The generic engine pushes a row blindly and the newest updated_at wins. For
// life_weeks that let a quick week started offline replace a whole plan
// imported on another device. So the writers (lifeSync.weeks.ts) mark their
// row `pending`, weeksTable.toRow refuses to send a pending row, and
// deliverWeeks() sends it instead: it is the engine's `beforeSync`, so it runs
// under the engine's lock before every flush and pull. It reads the server's
// copy first, then writes ONLY IF that copy is still the one it read (insert
// when there was none, else update … where updated_at = the one read), so
// whichever device arrives second sees the other's week and merges.
//
// The week stays in the outbox until the server has confirmed it, so a lost
// answer only repeats the merge, which adds nothing twice (appendQuick).

const TRIES = 3

/** No answer from the server, or a session to renew: wait, as the engine does. */
function mustWait(error: { code?: string }, status: number): boolean {
  const code = error.code ?? ''
  return (status === 0 && code === '') || code.startsWith('PGRST30') || (status === 401 && code === '')
}

/**
 * Deliver every week this device still has to send. Throws when the server
 * cannot be reached (the engine then drops this flush or pull and tries again
 * later). When the server answers with a refusal the week simply stays queued:
 * the engine counts the try and, after its usual cap, reports it.
 */
export async function deliverWeeks(): Promise<void> {
  const queued = await db.outbox.filter((e) => e.table === 'life_weeks' && e.op === 'upsert' && !e.dead).toArray()
  let delivered = false
  for (const id of new Set(queued.map((e) => e.rowId))) if (await deliverWeek(id)) delivered = true
  // Under a pull nothing else would push what waits behind the week (or the ticks it moved).
  if (delivered) void engine.flush()
}

async function deliverWeek(id: string): Promise<boolean> {
  if (!supabase) return false
  for (let i = 0; i < TRIES; i++) {
    const { mine, seqs } = await db.transaction('r', db.lifeWeeks, db.outbox, async () => {
      const own = await queuedFor(id)
      return { mine: await db.lifeWeeks.get(id), seqs: own.map((e) => e.seq!) }
    })
    if (!mine || seqs.length === 0) return false

    const read = await supabase.from('life_weeks').select(weeksTable.columns).eq('id', id)
    if (read.error) {
      if (mustWait(read.error, read.status)) throw new Error('life_weeks: server not reachable')
      return false
    }
    const raw = (read.data as unknown as { updated_at: number }[])[0]
    const { week, merged, write } = resolve(mine, raw)
    const ticks = await quickTicks(id, merged ?? [])

    if (write) {
      const row = weeksTable.toRow(week) as never
      const table = supabase.from('life_weeks')
      const { data, error, status } = raw
        ? await table.update(row).eq('id', id).eq('updated_at', raw.updated_at).select('id')
        : await table.insert(row).select('id')
      // Another device wrote the week in the meantime: read it and start again.
      if (error?.code === '23505' || (!error && data.length === 0)) continue
      if (error) {
        if (mustWait(error, status)) throw new Error('life_weeks: server not reachable')
        return false
      }
    }
    await settle(week, seqs, merged, ticks)
    return true
  }
  return false
}

const queuedFor = (id: string) =>
  db.outbox
    .where('rowId')
    .equals(id)
    .filter((e) => e.table === 'life_weeks' && !e.dead)
    .toArray()

/** What the week becomes, given the server's copy (`raw`, undefined when it has none). `merged` = two plans
 *  made apart became one: the focus lines whose id changed. */
function resolve(
  mine: LifeWeek,
  raw: { updated_at: number } | undefined,
): { week: LifeWeek; write: boolean; merged: MergedPlan['movedFocus'] | null } {
  const { pending: _sent, ...own } = mine
  if (!raw) return { week: own, merged: null, write: true }
  // Later than both, or the server's stale-write trigger would ignore it.
  const updatedAt = Math.max(Date.now(), own.updatedAt, Number(raw.updated_at) + 1)
  const theirs = readable(raw)
  if (!theirs) return { week: { ...own, updatedAt }, merged: null, write: true }
  if (sameOrigin(own, theirs)) {
    // Two edits of one plan: the last writer wins, as for every other row.
    const newer = own.updatedAt >= theirs.updatedAt
    return { week: newer ? own : theirs, merged: null, write: newer }
  }
  const { week, movedFocus } = mergeWeeks(own, theirs)
  return { week: { ...week, updatedAt }, merged: movedFocus, write: true }
}

/** The server's week, or null when its plan is too broken to merge into. */
function readable(raw: unknown): LifeWeek | null {
  try {
    const week = weeksTable.fromRow(raw as never)
    return [week.plan.focus, week.plan.tasks, week.plan.checkins].every(Array.isArray) ? week : null
  } catch {
    return null
  }
}

/** The ticks on the quick lines that are moving: this device's, else the server's (made on the other device). */
async function quickTicks(week: string, moved: MergedPlan['movedFocus']): Promise<LifeEntry[]> {
  if (moved.length === 0 || !supabase) return []
  const ids = moved.map((m) => entryId(week, 'focus', m.from))
  const local = (await db.lifeEntries.bulkGet(ids)).filter((e) => e !== undefined)
  if (local.length === ids.length) return local
  const { data, error } = await supabase.from('life_entries').select(entriesTable.columns).eq('week', week)
  if (error) throw new Error('life_entries: not read')
  const have = new Set(local.map((e) => e.id))
  const remote = (data as unknown as Parameters<typeof entriesTable.fromRow>[0][]).map((r) => entriesTable.fromRow(r))
  return [...local, ...remote.filter((e) => ids.includes(e.id) && !have.has(e.id))]
}

/**
 * Copy the ticks of the moved lines to the line they became, unless that one
 * has its own. Call it inside a transaction on lifeEntries and outbox.
 */
export async function moveTicks(
  week: string,
  moved: MergedPlan['movedFocus'],
  ticks: readonly LifeEntry[],
): Promise<void> {
  for (const { from, to } of moved) {
    const tick = ticks.find((e) => e.id === entryId(week, 'focus', from))
    const id = entryId(week, 'focus', to)
    if (!tick || (await db.lifeEntries.get(id))) continue
    await engine.upsert('life_entries', { ...tick, id, ref: to, updatedAt: Date.now() })
  }
}

/** The server has the week: take it here too, unless it was edited again meanwhile (then it goes round again). */
async function settle(week: LifeWeek, seqs: number[], merged: MergedPlan['movedFocus'] | null, ticks: LifeEntry[]) {
  await db.transaction('rw', db.lifeWeeks, db.lifeEntries, db.outbox, async () => {
    await db.outbox.bulkDelete(seqs)
    const edited = (await queuedFor(week.id)).length > 0 ? await db.lifeWeeks.get(week.id) : undefined
    if (!edited) await db.lifeWeeks.put(week)
    // An imported plan edited meanwhile would now win as it is: give it the quick lines just merged. (A quick
    // week edited meanwhile is simply merged again.)
    else if (merged && !isQuickWeek(edited))
      await db.lifeWeeks.put({ ...edited, plan: appendQuick(edited.plan, week.plan).plan })
    await moveTicks(week.id, merged ?? [], ticks)
  })
}

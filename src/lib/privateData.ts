import type { Table } from 'dexie'
import { db, type OutboxTable } from './db'
import { engines } from './engines'
import { forgetLessonPlaces } from './lessonPlace'

// Owner-only data that stays readable in IndexedDB after the owner signs out
// (local-first: signing out never deletes anything by itself). SyncCard offers
// to remove it from the device right after a sign-out; it is NEVER run
// automatically. The tables come from the engine registry (lib/engines.ts):
// every engine with a privateScope (Habits, Life incl. Life Engines, Meal Diary, Soldi,
// Siti, Learning progress, the owner's custom events, event marks/prefs, event
// interests and the interest profile, the Esercizi workouts).
// Learning progress is per user since L23 (a guest's own progress is just as private on a shared device), and
// learningAccess goes with it: whose rows they were and a guest's cached course grants (learningAccess.ts).
// eserciziRun (the workout being done now) is on this device only and goes with the finished ones.
// NOT here on purpose: learningSketches (learningLocal.ts). The photo diary is
// local-only with no cloud copy, so "remove from this device" would destroy it
// for good, and it is written signed out too.

/** Local-only tables cleared with the private engines' tables. */
const EXTRA_PRIVATE_TABLES = ['learningAccess', 'eserciziRun'] as const

/** The remote tables of every private engine: their outbox entries carry the same private rows. */
export function privateRemotes(): Set<OutboxTable> {
  return new Set(engines.filter((e) => e.privateScope).flatMap((e) => e.sync.localTables().map((t) => t.remote)))
}

/** Local Dexie tables holding owner-only data (Dexie table names). */
export function privateTableNames(): string[] {
  const synced = engines.filter((e) => e.privateScope).flatMap((e) => e.sync.localTables().map((t) => t.name))
  return [...synced, ...EXTRA_PRIVATE_TABLES]
}

const privateTables = (): Table[] => privateTableNames().map((name) => db.table(name))

/** What the private-data texts (Settings, SyncCard) call it: one place, next
 *  to the table list above, so a new area is not forgotten in the copy. */
export const PRIVATE_DATA_LABEL = joinLabels([...new Set(engines.filter((e) => e.privateScope).map((e) => e.label))])

function joinLabels(labels: string[]): string {
  return labels.length < 2 ? labels.join('') : `${labels.slice(0, -1).join(', ')} e ${labels[labels.length - 1]}`
}

/** Confirm text for "remove private data from this device" (Settings + SyncCard). */
export function removePrivateDataConfirm(unsynced: number): { title: string; body: string } {
  const lost =
    unsynced > 0
      ? `\n\n${unsynced === 1 ? '1 modifica non è mai stata sincronizzata e andrà persa' : `${unsynced} modifiche non sono mai state sincronizzate e andranno perse`} per sempre.`
      : ''
  return {
    title: `Rimuovere i dati di ${PRIVATE_DATA_LABEL} da questo dispositivo?`,
    body: `La copia nel cloud resta: accedi di nuovo per riaverla.${lost}`,
  }
}

export interface PrivateDataSummary {
  /** Private rows stored on this device. */
  rows: number
  /** Outbox entries (pending or rejected) for them: changes the server has
   *  never received, lost for good if the data is removed. */
  unsynced: number
}

export async function privateDataSummary(): Promise<PrivateDataSummary> {
  const remotes = privateRemotes()
  const counts = await Promise.all(privateTables().map((t) => t.count()))
  const unsynced = (await db.outbox.toArray()).filter((e) => remotes.has(e.table)).length
  return { rows: counts.reduce((a, b) => a + b, 0), unsynced }
}

/** Delete every owner-only row from this device, plus its outbox entries (they
 *  hold the same data, and would otherwise push it again on the next sign-in).
 *  One transaction: all or nothing. The cloud copy is untouched. */
export async function clearPrivateData(): Promise<void> {
  const tables = privateTables()
  const remotes = privateRemotes()
  await db.transaction('rw', [...tables, db.outbox], async () => {
    for (const t of tables) await t.clear()
    const seqs = (await db.outbox.toArray()).filter((e) => remotes.has(e.table)).map((e) => e.seq!)
    await db.outbox.bulkDelete(seqs)
  })
  forgetLessonPlaces()
}

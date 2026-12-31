import type { WorkoutPlan, WorkoutSession } from '../../../lib/db'
import { readPlan, readSession } from '../../../lib/eserciziSync'
import { sanitizeGear, type Gear } from '../gear'
import { sanitizeVotes, type Votes } from '../votes'

// The workouts as a file, for whoever has no sync (the solo app) or wants a copy. A restore replaces everything with
// the file, after a question; a file with anything unreadable in it is refused whole, so nothing is lost in silence.

const FORMAT = 'esercizi-backup'
const VERSION = 1

export interface WorkoutBackup {
  plan: WorkoutPlan | null
  sessions: WorkoutSession[]
  gear: Gear | null
  votes: Votes
}

export const backupText = (b: WorkoutBackup, now: Date): string =>
  JSON.stringify({ format: FORMAT, version: VERSION, exportedAt: now.toISOString(), ...b }, null, 1)

/** How many things a list of workouts or a plan holds, whatever their shape: arrays inside arrays, counted. */
function pieces(v: unknown): number {
  if (typeof v !== 'object' || v === null) return 0
  return Object.values(v).reduce<number>((n, x) => n + (Array.isArray(v) ? 1 : 0) + pieces(x), 0)
}

/** Throws a message to show when the file is not a good backup. */
export function parseBackup(text: string): WorkoutBackup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Questo file non è un backup di Esercizi.')
  }
  const b = raw as Partial<Record<keyof WorkoutBackup | 'format' | 'version', unknown>> | null
  if (typeof b !== 'object' || b === null || b.format !== FORMAT || !Array.isArray(b.sessions))
    throw new Error('Questo file non è un backup di Esercizi.')
  if (typeof b.version !== 'number' || b.version > VERSION)
    throw new Error('Il backup viene da una versione più nuova: aggiorna prima l’app.')
  const plan = b.plan == null ? null : readPlan(b.plan)
  const sessions = b.sessions.map(readSession)
  const good = sessions.filter((s) => s !== null)
  const whole =
    (b.plan == null || plan !== null) &&
    good.length === sessions.length &&
    new Set(good.map((s) => s.id)).size === good.length &&
    // Reading leaves out what it does not understand: here that means the file is broken.
    pieces(good) === pieces(b.sessions) &&
    pieces(plan) === pieces(b.plan)
  if (!whole) throw new Error('Il file è rovinato: non è stato cambiato niente.')
  return { plan, sessions: good, gear: sanitizeGear(b.gear), votes: sanitizeVotes(b.votes) }
}

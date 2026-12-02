import { db, type LifeEngine, type LifeEngineKey } from './db'
import {
  emptyEngine,
  engineId,
  isEngineKey,
  isEngineScore,
  isMonthKey,
  normalizeIceberg,
  planEngineHistoryImport,
  planLead,
  type EngineHistory,
  type IcebergInput,
} from '../projects/life/model'
import { sync as engine } from './lifeSync'

// Life sync: writes to life_engines (the monthly Life Engines audit) and
// life_engine_weeks (the engine history import). Re-exported by lifeSync.ts.
// The engine is created in lifeSync.ts (the project's one *Sync.ts wrapper);
// this import is circular on purpose and only used inside function bodies,
// never at module load, so either module may be loaded first.

// --- Life Engines (Life → Month) --------------------------------------------

function checkEngine(month: string, key: LifeEngineKey): void {
  if (!isMonthKey(month)) throw new Error(`Not a month: ${month}`)
  if (!isEngineKey(key)) throw new Error(`Not an engine: ${String(key)}`)
}

async function engineRow(month: string, key: LifeEngineKey, now: number): Promise<LifeEngine> {
  return (await db.lifeEngines.get(engineId(month, key))) ?? emptyEngine(month, key, now)
}

/** Set (1-10) or clear (null) an engine's score for a month. A no-op writes nothing. */
export async function setEngineScore(month: string, key: LifeEngineKey, score: number | null): Promise<void> {
  checkEngine(month, key)
  if (score !== null && !isEngineScore(score)) throw new Error('The score is a whole number from 1 to 10')
  const now = Date.now()
  const row = await engineRow(month, key, now)
  if (row.score === score) return
  await engine.upsert('life_engines', { ...row, score, updatedAt: now })
}

/**
 * Make an engine the month's lead (clearing any other lead of that month, so
 * there is at most one) or drop its lead flag.
 */
export async function setEngineLead(month: string, key: LifeEngineKey, lead: boolean): Promise<void> {
  checkEngine(month, key)
  const rows = await db.lifeEngines.where('month').equals(month).toArray()
  const changes = planLead(rows, month, key, lead, Date.now())
  if (changes.length > 0) await engine.upsertMany('life_engines', changes)
}

/**
 * Save an engine's iceberg (layers, whys, lever, link): trimmed and capped by
 * normalizeIceberg; score and lead are kept. A no-op writes nothing.
 */
export async function saveEngineIceberg(month: string, key: LifeEngineKey, input: IcebergInput): Promise<void> {
  checkEngine(month, key)
  const now = Date.now()
  const row = await engineRow(month, key, now)
  const next = normalizeIceberg(input)
  const same =
    next.event === row.event &&
    next.pattern === row.pattern &&
    next.system === row.system &&
    next.belief === row.belief &&
    next.lever === row.lever &&
    next.link === row.link &&
    next.whys.length === row.whys.length &&
    next.whys.every((w, i) => w === row.whys[i])
  if (same) return
  await engine.upsert('life_engines', { ...row, ...next, updatedAt: now })
}

/**
 * Import the engine history (EA1b): upsert by week, only the new and changed
 * weeks are written, weeks absent from the history are kept. Returns how many
 * rows were written (0 = already up to date).
 */
export async function applyEngineHistoryImport(history: EngineHistory): Promise<number> {
  const plan = planEngineHistoryImport(history, await db.lifeEngineWeeks.toArray(), Date.now())
  if (plan.upserts.length > 0) await engine.upsertMany('life_engine_weeks', plan.upserts)
  return plan.upserts.length
}

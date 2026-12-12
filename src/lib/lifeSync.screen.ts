import { db } from './db'
import { planScreenImport, type ScreenFileDay } from '../projects/life/model/screenDays'
import { sync as engine } from './lifeSync'

// Life sync: writes to life_screen_days (measured screen time, one row per
// day). Re-exported by lifeSync.ts; the import back from it is a deliberate
// cycle, used only inside function bodies (see lifeSync.engines.ts).

/**
 * Import measured days (from the hub's `screen` links): upsert by day, only the
 * new and changed days are written, days absent from the link are kept.
 * Returns how many rows were written (0 = already up to date).
 */
export async function applyScreenImport(days: readonly ScreenFileDay[]): Promise<number> {
  const plan = planScreenImport(days, await db.lifeScreenDays.toArray(), Date.now())
  if (plan.upserts.length > 0) await engine.upsertMany('life_screen_days', plan.upserts)
  return plan.upserts.length
}

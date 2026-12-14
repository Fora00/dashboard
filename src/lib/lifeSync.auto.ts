import { db } from './db'
import { planAutoImport, type AutoFileDay } from '../projects/life/model/autoDays'
import { sync as engine } from './lifeSync'

// Life sync: writes to life_auto_days (HB-AUTO2: per-day counts of Notion
// sessions and chats reached, one row per day). Re-exported by lifeSync.ts;
// the import back from it is a deliberate cycle, used only inside function
// bodies (see lifeSync.engines.ts).

/**
 * Import per-day counts (from the hub's `auto-days` links): upsert by day, merged per key onto the stored
 * day, only new and changed days written, days absent from the link kept. Returns the rows written.
 */
export async function applyAutoDaysImport(days: readonly AutoFileDay[]): Promise<number> {
  const plan = planAutoImport(days, await db.lifeAutoDays.toArray(), Date.now())
  if (plan.upserts.length > 0) await engine.upsertMany('life_auto_days', plan.upserts)
  return plan.upserts.length
}

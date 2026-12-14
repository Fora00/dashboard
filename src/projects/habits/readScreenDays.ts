import { db, type LifeScreenDayData } from '../../lib/db'

/** Measured screen time by day (life_screen_days), for app-limits habits. Dexie only. */
export async function readScreenDays(): Promise<Map<string, LifeScreenDayData>> {
  return new Map((await db.lifeScreenDays.toArray()).map((r) => [r.id, r.data]))
}

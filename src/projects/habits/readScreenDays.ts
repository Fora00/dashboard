import { db, type LifeAutoDayData, type LifeScreenDayData } from '../../lib/db'

/** Measured screen time by day (life_screen_days), for app-limits habits. Dexie only. */
export async function readScreenDays(): Promise<Map<string, LifeScreenDayData>> {
  return new Map((await db.lifeScreenDays.toArray()).map((r) => [r.id, r.data]))
}

/** Per-day counts for the HB-AUTO2 habits (life_auto_days: Notion sessions, chats reached). Dexie only. */
export async function readAutoDays(): Promise<Map<string, LifeAutoDayData>> {
  return new Map((await db.lifeAutoDays.toArray()).map((r) => [r.id, r.data]))
}

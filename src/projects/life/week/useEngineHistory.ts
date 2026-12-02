import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEngineWeek } from '../../../lib/db'

/**
 * The engine history rows (EA1b, lifeEngineWeeks), oldest first; undefined
 * while loading. Pair it with the pure selectors in model/engineHistory.ts
 * (healthWeeks for the Physical Health lens / HB5d, talkWeeks, historyEngines).
 */
export function useEngineHistory(): LifeEngineWeek[] | undefined {
  return useLiveQuery(() => db.lifeEngineWeeks.orderBy('id').toArray(), [])
}

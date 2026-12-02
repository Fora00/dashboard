import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEngineKey } from '../../../lib/db'

/** The lead engine of a month (db.lifeEngines), or null. */
export function useMonthLead(month: string): LifeEngineKey | null | undefined {
  return useLiveQuery(async () => {
    const rows = await db.lifeEngines.where('month').equals(month).toArray()
    return rows.find((r) => r.lead)?.engine ?? null
  }, [month])
}

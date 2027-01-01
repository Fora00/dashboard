import { useLiveQuery } from 'dexie-react-hooks'
import { db, type SpiritPlay } from '../../lib/db'

/** The history, newest first; undefined while loading. */
export function usePlays(): SpiritPlay[] | undefined {
  return useLiveQuery(() => db.spiritPlays.orderBy('at').reverse().toArray())
}

/** The export always holds every game, so it takes the place of what was here. */
export async function replacePlays(plays: SpiritPlay[]): Promise<void> {
  await db.transaction('rw', db.spiritPlays, async () => {
    await db.spiritPlays.clear()
    await db.spiritPlays.bulkPut(plays)
  })
}

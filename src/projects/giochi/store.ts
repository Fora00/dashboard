import { useLiveQuery } from 'dexie-react-hooks'
import { db, type BoardPlay } from '../../lib/db'

/** The games played, all of them, newest first; undefined while loading. */
export function useBoardPlays(): BoardPlay[] | undefined {
  return useLiveQuery(() => db.boardPlays.orderBy('at').reverse().toArray())
}

/** The export always holds every game, so it takes the place of what was here. */
export async function replacePlays(plays: BoardPlay[]): Promise<void> {
  await db.transaction('rw', db.boardPlays, async () => {
    await db.boardPlays.clear()
    await db.boardPlays.bulkPut(plays)
  })
}

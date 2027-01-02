import { useLiveQuery } from 'dexie-react-hooks'
import { db, type BoardGame, type BoardPlay } from '../../lib/db'

/** The games played, all of them, newest first; undefined while loading. */
export function useBoardPlays(): BoardPlay[] | undefined {
  return useLiveQuery(() => db.boardPlays.orderBy('at').reverse().toArray())
}

/** Every title of the export, whatever its status; empty until an import made after 2027-01-02. */
export function useBoardGames(): BoardGame[] | undefined {
  return useLiveQuery(() => db.boardGames.toArray())
}

/** The export always holds everything, so it takes the place of what was here. */
export async function replaceAll({ plays, games }: { plays: BoardPlay[]; games: BoardGame[] }): Promise<void> {
  await db.transaction('rw', db.boardPlays, db.boardGames, async () => {
    await db.boardPlays.clear()
    await db.boardPlays.bulkPut(plays)
    await db.boardGames.clear()
    await db.boardGames.bulkPut(games)
  })
}

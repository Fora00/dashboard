import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { readSpiritPlay, SPIRIT_ISLAND, type SpiritPlay } from './reader'

/** The Spirit Island games of the board games history, newest first; undefined while loading. */
export function usePlays(): SpiritPlay[] | undefined {
  return useLiveQuery(async () => {
    const plays = await db.boardPlays.where('game').equals(SPIRIT_ISLAND).sortBy('at')
    return plays.reverse().map(readSpiritPlay)
  })
}

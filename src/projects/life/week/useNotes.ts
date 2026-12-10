import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeNoteEntry } from '../../../lib/db'

/** Every note for later (OF7), whatever week it was written in (undefined while loading). */
export function useNotes(): LifeNoteEntry[] | undefined {
  return useLiveQuery(
    async () => (await db.lifeEntries.filter((e) => e.kind === 'note').toArray()) as LifeNoteEntry[],
    [],
  )
}

import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { expiring, expiryText } from '../../cucina/pantry'
import { LinkRow } from './LinkRow'

/** Food in the house expired or about to (the Dispensa's own rule), the first to go named; nothing when there is none. */
export function ExpiringRow({ day }: { day: string }) {
  const pantry = useLiveQuery(() => db.cucinaPantry.toArray())
  const soon = pantry ? expiring(pantry, day) : []
  const first = soon[0]
  if (!first) return null
  const more = soon.length > 1 ? ` · +${soon.length - 1}` : ''
  return (
    <LinkRow
      project="cucina"
      title="⏰ In scadenza"
      summary={`${first.name}, ${expiryText(first.expires!, day)}${more}`}
    />
  )
}

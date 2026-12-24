import { useLiveQuery } from 'dexie-react-hooks'
import { Navigate } from 'react-router-dom'
import { db } from '../../lib/db'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { useOwner } from '../../lib/useOwner'

/** /cucina opens on Ricette for whoever has recipes here (the owner), on Alimenti for everybody else (friends by link). */
export function Cucina() {
  const owner = useOwner()
  const guest = useGuestViewer()
  const recipes = useLiveQuery(() => db.cucinaRecipes.count(), [])
  if (recipes === undefined) return null
  const mine = owner === true || (!guest && recipes > 0)
  return <Navigate to={mine ? '/cucina/ricettario' : '/cucina/glossario'} replace />
}

import { useAuth } from './useAuth'
import { useOwner } from './useOwner'

/**
 * True when someone is signed in and is NOT the owner: a guest looking at a
 * shared project. False while signed out (local use) and while the owner
 * check is still loading, so local pages never flash the guest copy.
 */
export function useGuestViewer(): boolean {
  const session = useAuth()
  const owner = useOwner()
  return Boolean(session) && owner === false
}

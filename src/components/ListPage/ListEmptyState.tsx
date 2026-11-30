import { useGuestViewer } from '../../lib/useGuestViewer'
import { EmptyState } from '../EmptyState'

/** What a guest sees on an empty shared list: the owner has not shared anything (yet). */
export const GUEST_EMPTY_HINT = 'Nothing shared with you yet — ask Francesco to invite you from the Sharing page.'

/**
 * The empty state of a project's main list. `hint` is the local/owner copy
 * ("… work offline"); a signed-in guest gets GUEST_EMPTY_HINT instead.
 */
export function ListEmptyState({ emoji, title, hint }: { emoji: string; title: string; hint: string }) {
  const guest = useGuestViewer()
  return <EmptyState emoji={emoji} title={title} hint={guest ? GUEST_EMPTY_HINT : hint} />
}

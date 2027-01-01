import { Navigate, useSearchParams } from 'react-router-dom'
import type { HubKindId } from './hubLink'

/** The old single-kind import pages (RV13): their links (?d=…) open the one import page with that part alone. */
export function ImportRedirect({ kind }: { kind: HubKindId }) {
  const [params] = useSearchParams()
  const query = new URLSearchParams(params.getAll('d').map((d) => [kind, d])).toString()
  return <Navigate to={`/import${query && `?${query}`}`} replace />
}

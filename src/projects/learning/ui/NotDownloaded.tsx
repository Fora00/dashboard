import { Link } from 'react-router-dom'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { useOnline } from '../../../lib/useOnline'

/** The content exists but its file could not be loaded: offline and never downloaded, or an app update pending. */
export function NotDownloaded() {
  const online = useOnline()
  return (
    <div>
      <EmptyState emoji="📥" title={online ? 'Contenuto non caricato' : 'Non scaricato su questo dispositivo'} />
      <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-300">
        {online
          ? 'Riprova: se non basta, chiudi e riapri l’app. I tuoi progressi sono al sicuro.'
          : 'Sei offline. Quando torni online, premi «Scarica per offline» in Learning. I tuoi progressi sono al sicuro.'}
      </p>
      <div className="mt-4 flex items-center justify-center gap-4">
        {/* A full reload: a failed import() can stay failed for the life of the page. */}
        <Button onClick={() => window.location.reload()}>Riprova</Button>
        <Link
          to="/learning"
          className="inline-flex min-h-10 items-center text-sm text-slate-500 dark:text-slate-400 underline"
        >
          ← Learning
        </Link>
      </div>
    </div>
  )
}

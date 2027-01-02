import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FOCUS_RING_INSET } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { TRIPS } from './trips'

/** Trips (/viaggi): one card each, its guide one tap away. */
export function Viaggi() {
  return (
    <div>
      <PageHeader emoji="🧳" title="Viaggi" />
      <ul className="space-y-3">
        {TRIPS.map((t) => (
          <li key={t.id}>
            <Card className="overflow-hidden p-0!">
              <Link to={`/viaggi/${t.id}`} className={`flex min-h-16 items-center gap-3 p-4 ${FOCUS_RING_INSET}`}>
                <span aria-hidden="true" className="text-3xl">
                  {t.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold">{t.name}</span>
                  <span className="block text-sm text-slate-600 dark:text-slate-300">{t.summary}</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}

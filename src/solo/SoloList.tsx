import { Link } from 'react-router-dom'
import { Card } from '../components/Card'
import { EmptyState } from '../components/EmptyState'
import { FOCUS_RING_INSET } from '../components/focus'
import { ProjectIcon } from '../components/ProjectIcon'
import { projects } from '../lib/projects'
import { SOLO_PART, type SoloId } from '../lib/soloProject'
import { SOLO_ROUTES } from './routes'

/** The start page of a link with several projects: just those, in the link's order. */
export function SoloList({ ids }: { ids: readonly SoloId[] }) {
  if (ids.length === 0) return <EmptyState emoji="🔗" title="In questo link non c’è nessun progetto" />
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Progetti</h1>
      <Card className="overflow-hidden p-0!">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {ids.map((id) => {
            const p = projects.find((x) => x.id === id)!
            return (
              <li key={id}>
                <Link
                  to={SOLO_ROUTES[id][0]!.path}
                  className={`flex min-h-16 items-center gap-3 px-4 py-2 ${FOCUS_RING_INSET}`}
                >
                  <ProjectIcon project={p} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{p.name}</span>
                    <span className="block text-sm text-slate-500 dark:text-slate-400">
                      {SOLO_PART[id] ?? p.description}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}

import { Link, Navigate } from 'react-router-dom'
import { FOCUS_RING_INSET } from '../../components/focus'
import { InstallHint } from '../../components/InstallHint'
import { ProjectIcon } from '../../components/ProjectIcon'
import { SkeletonList } from '../../components/Skeleton'
import { groupByArea } from '../../lib/groupByArea'
import { useAreaOrder } from '../../lib/useAreaOrder'
import { useNavBadges } from '../../lib/useNavBadges'
import { useOwner } from '../../lib/useOwner'
import { useVisibleProjects } from '../../lib/useVisibleProjects'

// The app's landing route. The owner lands on Life (2026-12-23): everything else is in the sidebar / ☰ menu.
// Guests and signed-out visitors cannot see Life, so they get their projects as icons.
export function Home() {
  const owner = useOwner()
  if (owner === undefined) return <SkeletonList rows={5} rowClassName="h-14" />
  return owner ? <Navigate to="/life" replace /> : <Launcher />
}

function Launcher() {
  const { visible, isStarred } = useVisibleProjects()
  const [areaOrder] = useAreaOrder()
  const badges = useNavBadges(new Set(visible.map((p) => p.id)))
  return (
    <div>
      <InstallHint />
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Progetti</h1>
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
        {groupByArea(visible, isStarred, areaOrder).map((section) => (
          <section key={section.id} aria-labelledby={`home-section-${section.id}`} className="min-w-0">
            <h2
              id={`home-section-${section.id}`}
              className="mb-1 flex min-h-6 items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300"
            >
              {section.color === null ? (
                <span aria-hidden="true" className="text-amber-500 dark:text-amber-400">
                  ★
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: section.color }}
                />
              )}
              {section.title}
            </h2>
            <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-5">
              {section.projects.map((p) => (
                <Link
                  key={p.id}
                  to={p.path}
                  className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-0.5 py-2 text-center transition-colors hover:bg-slate-200/60 active:bg-slate-300/60 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING_INSET}`}
                >
                  <span className="relative">
                    <ProjectIcon project={p} size="lg" />
                    {badges.has(p.id) && (
                      <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-600 px-1.5 text-xs font-semibold tabular-nums text-white ring-2 ring-white dark:ring-slate-900">
                        {badges.get(p.id)}
                      </span>
                    )}
                  </span>
                  <span className="line-clamp-2 w-full text-xs font-medium leading-tight">{p.name}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

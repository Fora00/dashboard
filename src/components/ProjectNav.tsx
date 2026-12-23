import { Link, useLocation } from 'react-router-dom'
import type { ProjectMeta } from '../lib/projects'
import { useAreaOrder } from '../lib/useAreaOrder'
import { activeProjectId, navSections } from '../lib/navModel'
import { useNavBadges } from '../lib/useNavBadges'
import { useVisibleProjects } from '../lib/useVisibleProjects'
import { FOCUS_RING_INSET } from './focus'
import { NavActiveBar } from './NavActiveBar'
import { NAV_ITEM as ITEM, NAV_ITEM_ACTIVE as ITEM_ACTIVE, NAV_ITEM_IDLE as ITEM_IDLE } from './navItem'
import { ProjectIcon } from './ProjectIcon'

// The one list of projects: in the Sidebar (from lg) and in the phone menu (MobileMenu). Sections by area in the
// order chosen in Settings, registry order inside, so entries never move under the finger.
export function ProjectNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation()
  const { visible, permitted, isStarred } = useVisibleProjects()
  const [areaOrder] = useAreaOrder()
  const badges = useNavBadges(new Set(visible.map((p) => p.id)))
  const activeId = activeProjectId(pathname)
  // A permitted but hidden project you are on still shows (extra entry).
  const current = permitted.find((p) => p.id === activeId) ?? null
  const sections = navSections(visible, isStarred, current, areaOrder)

  function renderItem(p: ProjectMeta) {
    const active = p.id === activeId
    const badge = badges.get(p.id)
    return (
      <li key={p.id}>
        <Link
          to={p.path}
          aria-current={active ? 'page' : undefined}
          onClick={onNavigate}
          aria-label={collapsed ? p.name : undefined}
          title={collapsed ? p.name : undefined}
          className={`${ITEM} ${collapsed ? 'justify-center px-0' : 'px-3'} ${active ? ITEM_ACTIVE : ITEM_IDLE} ${FOCUS_RING_INSET}`}
        >
          {active && <NavActiveBar />}
          <ProjectIcon project={p} size="sm" />
          {!collapsed && <span className="min-w-0 flex-1 truncate">{p.name}</span>}
          {!collapsed && badge !== undefined && (
            <span className="shrink-0 rounded-full bg-(--accent)/20 px-2 py-0.5 text-xs font-medium tabular-nums text-(--accent-border)">
              {badge}
            </span>
          )}
        </Link>
      </li>
    )
  }

  return (
    <nav aria-label="Progetti" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
      {sections.map((section, i) => {
        const headingId = `nav-section-${section.id}`
        return (
          <div key={section.id} className={i > 0 ? 'mt-4' : ''}>
            {collapsed ? (
              // Rail: the heading stays for screen readers; a hairline
              // separates the groups visually.
              <>
                <span id={headingId} className="sr-only">
                  {section.title}
                </span>
                {i > 0 && (
                  <div aria-hidden="true" className="mx-3 mb-3 border-t border-slate-200 dark:border-slate-800" />
                )}
              </>
            ) : (
              <p
                id={headingId}
                className="mb-1 flex items-center gap-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400"
              >
                {section.color === null ? (
                  <span aria-hidden="true" className="text-amber-500 dark:text-amber-400">
                    ★
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: section.color }}
                  />
                )}
                <span className="truncate">{section.title}</span>
              </p>
            )}
            <ul aria-labelledby={headingId} className="space-y-0.5">
              {section.projects.map(renderItem)}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

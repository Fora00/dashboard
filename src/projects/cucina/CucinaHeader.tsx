import { NavLink } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { segmentClass } from '../../components/SegmentedTabs'

const TABS = [
  ['/cucina', 'Stagione'],
  ['/cucina/glossario', 'Glossario'],
  ['/cucina/tecniche', 'Tecniche'],
  ['/cucina/ricettario', 'Ricettario'],
] as const

/** The project's four sections, side by side on each of them (UR1, 2026-12-23): no going back to change section. */
export function CucinaHeader() {
  return (
    <>
      <PageHeader emoji="🍳" title="Cucina" back={null} />
      <nav
        aria-label="Sezioni di Cucina"
        className="-mt-2 mb-4 flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
      >
        {TABS.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) => `flex items-center justify-center ${segmentClass('track', isActive)}`}
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  )
}

import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { segmentClass } from '../../components/SegmentedTabs'
import { useGuestViewer } from '../../lib/useGuestViewer'

const TRACK = 'flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800'

interface Tab {
  to: string
  label: string
  /** Other pages of the same section. */
  also?: string
}

const RICETTE: Tab = { to: '/cucina/ricettario', label: 'Ricette' }
const DISPENSA: Tab = { to: '/cucina/dispensa', label: 'Dispensa', also: '/cucina/ingredienti' }
const ALIMENTI: Tab = { to: '/cucina/glossario', label: 'Alimenti', also: '/cucina/calendario' }
const TECNICHE: Tab = { to: '/cucina/tecniche', label: 'Tecniche' }
const COSA_FACCIO: Tab = { to: '/cucina/ingredienti', label: 'Cosa ci faccio' }

function Tabs({ label, tabs, className = '' }: { label: string; tabs: readonly Tab[]; className?: string }) {
  const { pathname } = useLocation()
  return (
    <nav aria-label={label} className={`${TRACK} ${className}`}>
      {tabs.map(({ to, label: text, also }) => {
        const on = pathname === to || pathname === also
        return (
          <Link
            key={to}
            to={to}
            aria-current={on ? 'page' : undefined}
            className={`flex items-center justify-center ${segmentClass('track', on)}`}
          >
            {text}
          </Link>
        )
      })}
    </nav>
  )
}

/** The project's sections, side by side on each of them (UR1); `children` are the page's own actions, beside the title.
 *  A signed-in guest gets the public ones only: recipes and pantry are the owner's. */
export function CucinaHeader({ children }: { children?: ReactNode }) {
  const guest = useGuestViewer()
  return (
    <>
      <PageHeader emoji="🍳" title="Cucina" back={null}>
        {/* Always there, so the sections stay at the same height on every page. */}
        <div className="flex min-h-10 items-center gap-2">{children}</div>
      </PageHeader>
      <Tabs
        label="Sezioni di Cucina"
        tabs={guest ? [ALIMENTI, COSA_FACCIO, TECNICHE] : [RICETTE, DISPENSA, ALIMENTI, TECNICHE]}
        className="-mt-2 mb-4"
      />
    </>
  )
}

/** The pantry's two halves: what is there, and what to make with it. */
export function DispensaTabs() {
  return (
    <Tabs label="Vista della dispensa" tabs={[{ to: DISPENSA.to, label: 'Cosa ho' }, COSA_FACCIO]} className="mb-4" />
  )
}

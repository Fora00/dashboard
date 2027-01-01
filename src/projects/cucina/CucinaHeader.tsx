import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { segmentClass } from '../../components/SegmentedTabs'
import { sync } from '../../lib/cucinaSync'
import { SOLO_BACK, SOLO_PAGE } from '../../lib/soloPage'
import { useGuestViewer } from '../../lib/useGuestViewer'

// Five sections must fit an iPhone's width: tighter there, scrolling if the text is larger.
const TRACK = 'flex gap-0.5 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800'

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
const MANUALE: Tab = { to: '/cucina/manuale', label: 'Manuale' }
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
            className={`flex items-center justify-center max-sm:!px-1 ${segmentClass('track', on)}`}
          >
            {text}
          </Link>
        )
      })}
    </nav>
  )
}

/** A solo app has foods and techniques only; a signed-in guest the public sections. */
const sections = (guest: boolean): readonly Tab[] =>
  SOLO_PAGE
    ? [ALIMENTI, TECNICHE]
    : guest
      ? [ALIMENTI, COSA_FACCIO, TECNICHE]
      : [RICETTE, DISPENSA, ALIMENTI, TECNICHE, MANUALE]

/** The project's sections, side by side on each of them (UR1); `children` are the page's own actions, beside the title.
 *  A signed-in guest gets the public ones only: recipes, pantry and manual are the owner's. */
export function CucinaHeader({ children }: { children?: ReactNode }) {
  const guest = useGuestViewer()
  return (
    <>
      <PageHeader emoji="🍳" title="Cucina" back={SOLO_BACK} sync={guest ? undefined : sync}>
        {/* Always there, so the sections stay at the same height on every page. */}
        <div className="flex min-h-10 items-center gap-2">{children}</div>
      </PageHeader>
      <Tabs label="Sezioni di Cucina" tabs={sections(guest)} className="-mt-2 mb-4" />
    </>
  )
}

/** The pantry's two halves: what is there, and what to make with it. */
export function DispensaTabs() {
  return (
    <Tabs label="Vista della dispensa" tabs={[{ to: DISPENSA.to, label: 'Cosa ho' }, COSA_FACCIO]} className="mb-4" />
  )
}

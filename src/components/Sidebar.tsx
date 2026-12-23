import { Link, useLocation } from 'react-router-dom'
import { isHomePath } from '../lib/navModel'
import { setSidebarCollapsed, useSidebarCollapsed } from '../lib/useSidebarCollapsed'
import { comboLabel } from '../lib/useHotkey'
import { FOCUS_RING_INSET } from './focus'
import { HelpButton } from './HelpButton'
import { OnlineBadge } from './OnlineBadge'
import { NavActiveBar } from './NavActiveBar'
import { NAV_ITEM as ITEM, NAV_ITEM_ACTIVE as ITEM_ACTIVE } from './navItem'
import { ProjectNav } from './ProjectNav'

// App shell sidebar (UI1). Rendered only from lg (1024px) up — Layout hides it
// with CSS below that: phones and iPad portrait open the same list (ProjectNav)
// from the header's ☰ (MobileMenu).
// Collapsed = icon-only rail, a per-device preference (shared state, so the
// `[` hotkey and the button agree: lib/useSidebarCollapsed.ts).
const FOOT_BTN = `flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 active:bg-slate-300/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING_INSET}`

export function Sidebar({ onOpenPalette, onOpenHelp }: { onOpenPalette: () => void; onOpenHelp: () => void }) {
  const { pathname } = useLocation()
  const collapsed = useSidebarCollapsed()
  const homeActive = isHomePath(pathname)

  return (
    <aside
      // Sticky, full viewport height minus the safe areas (body already pads
      // them), with its own scroll. Hidden below lg.
      className={`sticky hidden shrink-0 flex-col border-r border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-slate-900/70 lg:flex ${
        collapsed ? 'w-16' : 'w-64'
      }`}
      style={{
        top: 'env(safe-area-inset-top)',
        height: 'calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
      }}
    >
      <div
        className={`flex items-center gap-1 border-b border-slate-200 p-2 dark:border-slate-800 ${collapsed ? 'flex-col' : ''}`}
      >
        <Link
          to="/"
          aria-current={homeActive ? 'page' : undefined}
          aria-label={collapsed ? 'Dashboard home' : undefined}
          title={collapsed ? 'Dashboard' : undefined}
          className={`${ITEM} min-w-10 flex-1 text-lg font-semibold tracking-tight ${collapsed ? 'justify-center px-0' : 'px-3'} ${
            homeActive ? ITEM_ACTIVE : 'text-slate-900 dark:text-slate-100'
          } ${FOCUS_RING_INSET}`}
        >
          {homeActive && <NavActiveBar />}
          <span aria-hidden="true">🏠</span>
          {!collapsed && <span>Dashboard</span>}
        </Link>
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!collapsed)}
          aria-pressed={collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 active:bg-slate-300/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING_INSET}`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width={18}
            height={18}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18" />
            <path d={collapsed ? 'm14 9 3 3-3 3' : 'm16 15-3-3 3-3'} />
          </svg>
        </button>
      </div>

      <ProjectNav collapsed={collapsed} />

      <div
        className={`flex items-center gap-1 border-t border-slate-200 p-2 dark:border-slate-800 ${collapsed ? 'flex-col' : ''}`}
      >
        <OnlineBadge compact={collapsed} />
        <span className={collapsed ? '' : 'flex-1'} />
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Search and commands"
          title={`Search and commands (${comboLabel('mod+k')})`}
          className={FOOT_BTN}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width={18}
            height={18}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
        <HelpButton onClick={onOpenHelp} placement={collapsed ? 'above-start' : 'above'} />
      </div>
    </aside>
  )
}

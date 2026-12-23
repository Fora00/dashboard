import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './ErrorBoundary'
import { InstallHint } from './InstallHint'
import { OnlineBadge } from './OnlineBadge'
import { OfflineBanner } from './OfflineBanner'
import { SyncHealth } from './SyncHealth'
import { OfflineSince } from './OfflineSince'
import { SkeletonList } from './Skeleton'
import { UpdateToast } from './UpdateToast'
import { ErrorFlash } from './ErrorFlash'
import { recordOpen } from '../lib/projectStats'
import { useHomeScreenMeta } from '../lib/homeScreenMeta'
import { useProjectAccent } from '../lib/useProjectAccent'
import { activeProjectId, contentWidthClass, layoutForPath } from '../lib/navModel'
import { Sidebar } from './Sidebar'
import { MobileMenu } from './MobileMenu'
import { ICON_BUTTON } from './Button'
import { FOCUS_RING } from './focus'
import { ConfirmHost } from './ConfirmDialog'
import { CommandPalette } from './CommandPalette'
import { HelpButton } from './HelpButton'
import { ShortcutsSheet } from './ShortcutsSheet'
import { useHotkey } from '../lib/useHotkey'
import { toggleSidebarCollapsed } from '../lib/useSidebarCollapsed'

export function Layout() {
  const location = useLocation()
  const lastCounted = useRef<string | null>(null)
  // Project accent as CSS variables on the root (IC3), and the per-project
  // Home Screen icon/name experiment (IC4). Off-project: indigo defaults.
  const accent = useProjectAccent()
  useHomeScreenMeta(location.pathname)

  // Count an "open" wherever the user arrives from — card tap, deep link,
  // back/forward navigation, and the PWA start URL all land here since every
  // route renders through this Layout. The ref guards StrictMode's dev-only
  // double-invocation without preventing a real re-visit of the same path
  // from counting again.
  useEffect(() => {
    if (lastCounted.current === location.pathname) return
    lastCounted.current = location.pathname
    // Sub-pages count for their project (/life/oggi -> life).
    const id = activeProjectId(location.pathname)
    if (id) void recordOpen(id)
  }, [location.pathname])

  // A guest who just redeemed a project invite (JoinProject navigates here
  // with state.joined) lands on the project with the PWA install tip on top.
  // (Home mounts its own hint, so skip it there.)
  const justJoined = location.pathname !== '/' && (location.state as { joined?: boolean } | null)?.joined === true

  // Content width (UI1): narrow/wide per project from lg up, see navModel.ts.
  const layout = layoutForPath(location.pathname)
  const mainRef = useRef<HTMLElement>(null)

  // Global shortcuts (lib/shortcuts.ts): palette, help, sidebar.
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const closePalette = () => setPaletteOpen(false)
  const openHelp = () => setHelpOpen(true)
  useHotkey(
    'mod+k',
    (e) => {
      e.preventDefault()
      setHelpOpen(false)
      setMenuOpen(false)
      setPaletteOpen((o) => !o)
    },
    { allowInInput: true },
  )
  useHotkey('?', () => setHelpOpen(true), {
    enabled: !paletteOpen && !helpOpen && !menuOpen,
  })
  useHotkey('[', () => toggleSidebarCollapsed(), {
    enabled: !paletteOpen && !helpOpen,
  })

  return (
    <div
      style={accent?.vars as CSSProperties | undefined}
      className="accent-scope min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100"
    >
      {/* Skip link: focuses <main> directly. A plain href="#main" would be
          read by HashRouter as a route change. */}
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
        className={`sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4 dark:bg-slate-800 dark:text-slate-100 ${FOCUS_RING}`}
      >
        Skip to content
      </a>
      {/* Shell (UI1): below lg (1024px) the header + one column, as before;
          from lg a persistent sidebar (Sidebar hides itself below lg) and the
          content area beside it. Width-driven only, no device sniffing. */}
      <div className="lg:flex">
        <Sidebar onOpenPalette={() => setPaletteOpen(true)} onOpenHelp={openHelp} />
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/90">
            <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-label="Apri menu"
                  aria-haspopup="dialog"
                  className={`-ml-2 ${ICON_BUTTON}`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width={22}
                    height={22}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                  >
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  </svg>
                </button>
                <Link to="/" className="flex min-h-10 items-center text-lg font-semibold tracking-tight">
                  Dashboard
                </Link>
              </div>
              <div className="flex items-center gap-1">
                <OnlineBadge />
                <HelpButton onClick={openHelp} />
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Search and commands"
                  className={`flex size-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 active:bg-slate-300/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING}`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width={20}
                    height={20}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                </button>
              </div>
            </div>
            {accent && (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-px h-0.5"
                style={{
                  backgroundImage: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
                }}
              />
            )}
          </header>
          {/* lg+: no header (the sidebar carries title and status), but the
              2px accent line stays on top of the content area. */}
          {accent && (
            <div
              aria-hidden="true"
              className="sticky z-10 hidden h-0.5 lg:block"
              style={{
                top: 'env(safe-area-inset-top)',
                backgroundImage: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
              }}
            />
          )}
          <OfflineBanner />
          <SyncHealth />
          <OfflineSince />
          {/* data-layout / layout-* class / --content-max let pages adapt to
              the column width. Deliberately NOT a container-type here: that
              would make <main> the containing block of the pages' fixed
              snackbars and FABs. Pages put @container on their own blocks. */}
          <main
            id="main-content"
            ref={mainRef}
            tabIndex={-1}
            data-layout={layout}
            style={
              {
                '--content-max':
                  layout === 'full' ? '96rem' : layout === 'wide' ? 'var(--container-6xl)' : 'var(--container-3xl)',
              } as CSSProperties
            }
            className={`layout-${layout} mx-auto w-full px-4 py-6 pb-16 focus:outline-none ${contentWidthClass(layout)}`}
          >
            <ErrorBoundary resetKey={location.pathname}>
              {justJoined && <InstallHint />}
              <Suspense fallback={<SkeletonList rows={5} rowClassName="h-14" />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={closePalette} onShowShortcuts={openHelp} />
      <ShortcutsSheet open={helpOpen} onClose={() => setHelpOpen(false)} />
      <ConfirmHost />
      <UpdateToast />
      <ErrorFlash />
    </div>
  )
}

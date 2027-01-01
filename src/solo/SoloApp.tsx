import { Suspense, type CSSProperties } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { ConfirmHost } from '../components/ConfirmDialog'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { InstallHint } from '../components/InstallHint'
import { SkeletonList } from '../components/Skeleton'
import { UpdateToast } from '../components/UpdateToast'
import { contentWidthClass, layoutForPath } from '../lib/navModel'
import { SOLO_LIST } from '../lib/soloPage'
import type { SoloId } from '../lib/soloProject'
import { useProjectAccent } from '../lib/useProjectAccent'
import { SOLO_ROUTES } from './routes'
import { SoloList } from './SoloList'

/** One project alone (SH2, lib/soloProject.ts), or the few of one link, with a list to start from. Any other address goes
 *  back to the start. */
export function SoloApp({ ids }: { ids: readonly SoloId[] }) {
  const only = ids.length === 1 ? ids[0] : undefined
  return (
    <HashRouter>
      <Routes>
        <Route element={<SoloLayout />}>
          {!only && <Route index element={<SoloList ids={ids} />} />}
          {ids
            .flatMap((id) => SOLO_ROUTES[id])
            .map((r) => (
              <Route key={r.path} path={r.path} element={r.element} />
            ))}
          <Route path="*" element={<ToStart path={only ? SOLO_ROUTES[only][0]!.path : '/'} />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

/** Keyed, so an address typed while this is still redirecting is sent back too. */
function ToStart({ path }: { path: string }) {
  return <Navigate key={useLocation().key} to={path} replace />
}

function SoloLayout() {
  const { pathname } = useLocation()
  const accent = useProjectAccent()
  return (
    <div
      style={accent?.vars as CSSProperties | undefined}
      className="accent-scope min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100"
    >
      <main
        id="main-content"
        className={`mx-auto w-full px-4 py-6 pb-16 ${contentWidthClass(layoutForPath(pathname))}`}
      >
        <ErrorBoundary resetKey={pathname}>
          {!SOLO_LIST && <InstallHint />}
          <Suspense fallback={<SkeletonList rows={5} rowClassName="h-14" />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <UpdateToast />
      <ConfirmHost />
    </div>
  )
}

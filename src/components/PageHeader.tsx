import { Link, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { CloudSync } from '../lib/cloudSync'
import { projectForPath } from '../lib/accent'
import { SOLO_BACK, SOLO_PAGE } from '../lib/soloPage'
import { useProjectAccent } from '../lib/useProjectAccent'
import { SyncCloud } from './SyncCloud'

interface BackTarget {
  to: string
  label: string
  /** Runs instead of following `to` (a real Back, or a question first). */
  onClick?: (() => void) | undefined
}

interface Props {
  emoji: string
  title: string
  subtitle?: string
  /** Back link; by default a sub-page links to its project, a project page has none (the menu is always there). null = none. */
  back?: BackTarget | null
  /** The project's sync engine: a ☁️ beside the title opens its sync sheet ('account' = sign-in only). */
  sync?: CloudSync | 'account' | undefined
  children?: ReactNode
}

/** "← label" link above a page title. */
export function BackLink({
  to,
  onClick,
  children,
}: {
  to: string
  onClick?: (() => void) | undefined
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      onClick={(e) => {
        if (!onClick || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        onClick()
      }}
      className="-mt-2.5 mb-0.5 inline-flex min-h-10 items-center text-sm text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
    >
      ← {children}
    </Link>
  )
}

function defaultBack(pathname: string): BackTarget | null {
  const project = projectForPath(pathname)
  if (!project) return { to: '/', label: 'Progetti' }
  if (pathname !== project.path) return { to: project.path, label: project.name }
  if (SOLO_PAGE) return SOLO_BACK
  // Tools are not in the menu: they are listed on Strumenti.
  return project.tool ? { to: '/strumenti', label: 'Strumenti' } : null
}

export function PageHeader({ emoji, title, subtitle, back, sync, children }: Props) {
  // Accent marker only on project pages; join pages keep the plain title.
  const accent = useProjectAccent()
  const { pathname } = useLocation()
  const link = back === undefined ? defaultBack(pathname) : back
  return (
    <div className="mb-6">
      {link && (
        <BackLink to={link.to} onClick={link.onClick}>
          {link.label}
        </BackLink>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {accent && (
                <span
                  aria-hidden="true"
                  className="mr-2.5 inline-block h-6 w-1 rounded-full align-[-0.2em]"
                  style={{ backgroundImage: 'linear-gradient(180deg, var(--accent), var(--accent-2))' }}
                />
              )}
              <span className="mr-2">{emoji}</span>
              {title}
            </h1>
            {sync && !SOLO_PAGE && <SyncCloud sync={sync} />}
          </div>
          {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}

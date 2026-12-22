import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { CloudSync } from '../lib/cloudSync'
import { useProjectAccent } from '../lib/useProjectAccent'
import { SyncCloud } from './SyncCloud'

interface Props {
  emoji: string
  title: string
  subtitle?: string
  /** Back link; defaults to "← All projects". */
  back?: { to: string; label: string }
  /** The project's sync engine: a ☁️ beside the title opens its sync sheet ('account' = sign-in only). */
  sync?: CloudSync | 'account' | undefined
  children?: ReactNode
}

/** "← label" link above a page title. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="mb-3 inline-block text-sm text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
    >
      ← {children}
    </Link>
  )
}

export function PageHeader({ emoji, title, subtitle, back, sync, children }: Props) {
  // Accent marker only on project pages; join pages keep the plain title.
  const accent = useProjectAccent()
  return (
    <div className="mb-6">
      <BackLink to={back?.to ?? '/'}>{back?.label ?? 'All projects'}</BackLink>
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
            {sync && <SyncCloud sync={sync} />}
          </div>
          {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}

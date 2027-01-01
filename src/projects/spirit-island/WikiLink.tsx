import type { ReactNode } from 'react'
import { FOCUS_RING } from '../../components/focus'
import { wikiUrl } from './wiki'

/** Opens the fan wiki in a new tab. */
export function WikiLink({ name, label, children }: { name: string; label?: string; children: ReactNode }) {
  return (
    <a
      href={wikiUrl(name)}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg px-2 underline ${FOCUS_RING}`}
    >
      {children}
    </a>
  )
}

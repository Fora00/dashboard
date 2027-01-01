import type { HTMLAttributes } from 'react'
import { FOCUS_RING } from './focus'

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  // Only a focusable / clickable card gets a keyboard focus ring.
  const interactive = rest.onClick !== undefined || rest.tabIndex !== undefined
  return <div className={`card p-4 ${interactive ? FOCUS_RING : ''} ${className}`} {...rest} />
}

import type { ReactNode } from 'react'
import { FOCUS_RING_INSET } from '../../components/focus'

/** One file, one row: name and one secondary line. A tap opens its actions (the children) below. */
export function FileRow({
  name,
  detail,
  open,
  onToggle,
  children,
}: {
  name: string
  detail?: string | undefined
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex min-h-14 w-full flex-col justify-center gap-0.5 rounded-xl px-4 py-2 text-left ${FOCUS_RING_INSET}`}
      >
        <span className={`w-full text-sm font-medium ${open ? 'break-all' : 'truncate'}`}>{name}</span>
        {detail && <span className="w-full truncate text-xs text-slate-500 dark:text-slate-400">{detail}</span>}
      </button>
      {open && <div className="flex flex-wrap gap-2 px-4 pb-3">{children}</div>}
    </li>
  )
}

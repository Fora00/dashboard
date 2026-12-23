import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonClass } from './Button'
import { FOCUS_RING_INSET } from './focus'

export interface MoreMenuItem {
  label: string
  /** A route, or an action. */
  to?: string
  onSelect?: () => void
  /** Small count beside the label; the button shows it too. */
  badge?: number
}

const BADGE =
  'rounded-full bg-amber-200 px-1.5 text-xs font-medium tabular-nums text-amber-900 dark:bg-amber-800 dark:text-amber-100'

const ITEM = `flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm text-slate-800 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-100 dark:hover:bg-slate-700 dark:active:bg-slate-600 ${FOCUS_RING_INSET}`

/**
 * A page header's "⋯" menu: the rarely used actions and views behind one
 * button (Life, Habits). Closes on Escape, on a tap outside and on picking an
 * item.
 */
export function MoreMenu({ items }: { items: MoreMenuItem[] }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const id = useId()
  const total = items.reduce((n, i) => n + (i.badge ?? 0), 0)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    box.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box} className="relative">
      <button
        ref={toggle}
        type="button"
        aria-label={total > 0 ? `Altro (${total})` : 'Altro'}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className={`${buttonClass('ghost')} min-w-10 px-2 text-lg`}
      >
        ⋯{total > 0 && <span className={BADGE}>{total}</span>}
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          aria-label="Altro"
          className="absolute right-0 z-20 mt-1 min-w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800"
        >
          {items.map((i) => {
            const content = (
              <>
                <span className="flex-1">{i.label}</span>
                {i.badge !== undefined && i.badge > 0 && <span className={BADGE}>{i.badge}</span>}
              </>
            )
            return i.to !== undefined ? (
              <Link key={i.label} to={i.to} role="menuitem" onClick={() => setOpen(false)} className={ITEM}>
                {content}
              </Link>
            ) : (
              <button
                key={i.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  i.onSelect?.()
                }}
                className={ITEM}
              >
                {content}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonClass } from '../../components/Button'
import { FOCUS_RING_INSET } from '../../components/focus'

/**
 * The Life header's "⋯" menu (LF2): the rarely used actions (Importa,
 * Modifica settimana) behind one button. Closes on Escape, on a tap outside
 * and on picking an item.
 */
export function LifeMenu({ items }: { items: { to: string; label: string }[] }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const id = useId()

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
        aria-label="Altro"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className={`${buttonClass('ghost')} min-w-10 px-2 text-lg`}
      >
        ⋯
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          aria-label="Altro"
          className="absolute right-0 z-20 mt-1 min-w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800"
        >
          {items.map((i) => (
            <Link
              key={i.to}
              to={i.to}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={`flex min-h-11 items-center px-4 text-sm text-slate-800 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-100 dark:hover:bg-slate-700 dark:active:bg-slate-600 ${FOCUS_RING_INSET}`}
            >
              {i.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

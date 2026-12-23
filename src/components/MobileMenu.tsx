import { useRef } from 'react'
import { useModalDialog } from '../lib/useModalDialog'
import { ICON_BUTTON } from './Button'
import { ProjectNav } from './ProjectNav'

/** Below lg: the project list in a panel from the left, opened by the header's ☰. Native <dialog>, like Sheet. */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useModalDialog(ref, open)
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-label="Menu"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-slate-900 backdrop:bg-black/50 dark:text-slate-100"
    >
      <div
        className="flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-slate-900"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingLeft: 'env(safe-area-inset-left)',
          boxSizing: 'content-box',
          height: 'calc(100% - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
        }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 py-2 pl-5 pr-2 dark:border-slate-800">
          <span className="text-lg font-semibold tracking-tight">Progetti</span>
          <button type="button" onClick={onClose} aria-label="Chiudi menu" className={ICON_BUTTON}>
            ✕
          </button>
        </div>
        {open && <ProjectNav onNavigate={onClose} />}
      </div>
    </dialog>
  )
}

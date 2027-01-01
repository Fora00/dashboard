import { Toast } from './Toast'

// Toast with an "Annulla" action. Pair with useUndoSnackbar.ts: render
// `pending && <Snackbar label={pending.label} onUndo={confirmUndo} />`.
// It sits above UpdateToast (same spot, z-30): Annulla lasts a few seconds, the update can wait.

interface SnackbarProps {
  label: string
  onUndo: () => void
}

export function Snackbar({ label, onUndo }: SnackbarProps) {
  return (
    <Toast className="z-40">
      <span className="line-clamp-2 min-w-0 break-words">{label}</span>
      <button type="button" onClick={onUndo}>
        Annulla
      </button>
    </Toast>
  )
}

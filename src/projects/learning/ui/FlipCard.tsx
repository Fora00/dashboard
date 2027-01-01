import type { ReactNode } from 'react'
import { Button } from '../../../components/Button'
import { FOCUS_RING } from '../../../components/focus'

/**
 * The tap-to-flip card shared by the module flashcards and the vocabulary deck. The text is text, not the name of a
 * button, so a screen reader reads it (each word in its own language) and says the new face when it turns; a tap
 * anywhere flips it, the button inside is for the keyboard and for VoiceOver.
 */
export function FlipCard({
  onFlip,
  label,
  tag,
  children,
}: {
  onFlip: () => void
  label: string
  tag: string
  children: ReactNode
}) {
  return (
    <div
      onClick={onFlip}
      className="flex min-h-48 w-full cursor-pointer flex-col justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 pt-6 pb-2 dark:border-slate-700 dark:bg-slate-800/50"
    >
      <div aria-live="polite" aria-atomic className="flex flex-1 flex-col justify-center gap-3">
        <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300">{tag}</p>
        {children}
      </div>
      {/* No handler of its own: its click reaches the card. */}
      <button
        type="button"
        className={`min-h-10 self-start rounded-lg text-sm text-slate-500 underline underline-offset-2 dark:text-slate-400 ${FOCUS_RING}`}
      >
        {label}
      </button>
    </div>
  )
}

/** "Lo so" / "Non ancora" under a flipped card; the hint shows while it is face-up. */
export function FlipActions({
  flipped,
  hint,
  onKnown,
  onLater,
}: {
  flipped: boolean
  hint: string
  onKnown: () => void
  onLater: () => void
}) {
  return flipped ? (
    <div className="flex flex-wrap gap-2">
      <Button onClick={onKnown}>Lo so</Button>
      <Button variant="ghost" onClick={onLater}>
        Non ancora
      </Button>
    </div>
  ) : (
    <p className="text-sm text-slate-500 dark:text-slate-400">{hint}</p>
  )
}

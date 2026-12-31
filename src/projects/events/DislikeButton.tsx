import { FOCUS_RING } from '../../components/focus'
import type { EventItem } from './types'
import { isManual } from './custom'
import { ThumbsDownIcon } from './icons'

/**
 * 👎: learn from it and hide the event (toggleDislike, src/lib/eventInterestSync.ts).
 * Its opposite is the ★. Not shown on hand-added events: the owner picked those.
 * `inline`: a 40px icon in the list card's bottom row; `row`: labelled, for the detail panel.
 */
export function DislikeButton({
  event: e,
  disliked,
  onDislike,
  variant,
}: {
  event: EventItem
  disliked: boolean
  onDislike: (e: EventItem) => void
  variant: 'inline' | 'row'
}) {
  if (isManual(e)) return null
  const look =
    variant === 'inline'
      ? `size-10 shrink-0 ${disliked ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'} hover:bg-slate-100 active:bg-slate-200 dark:hover:bg-slate-700 dark:active:bg-slate-600`
      : `min-h-10 w-full gap-1.5 border px-3 text-sm ${
          disliked
            ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
            : 'border-slate-200 text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 dark:active:bg-slate-600'
        }`
  return (
    <button
      type="button"
      onClick={() => onDislike(e)}
      aria-pressed={disliked}
      aria-label={`Non fa per me: ${e.title}`}
      title={disliked ? 'Tocca per annullare' : 'Non fa per me: lo nasconde'}
      className={`flex items-center justify-center rounded-lg transition-colors ${look} ${FOCUS_RING}`}
    >
      <ThumbsDownIcon filled={disliked} />
      {variant === 'row' && 'Non fa per me'}
    </button>
  )
}

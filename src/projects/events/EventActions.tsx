import { shareOrCopy } from '../../lib/share'
import { SOLO_PAGE } from '../../lib/soloPage'
import { useFlash } from '../../lib/useFlash'
import { FOCUS_RING } from '../../components/focus'
import type { EventItem } from './types'
import { addToCalendar } from './ics'
import {
  CalendarPlusIcon,
  CheckCircleIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  PencilIcon,
  ShareIcon,
  StarIcon,
  ThingsIcon,
} from './icons'
import { isManual } from './custom'
import { eventPlace } from './display'
import { buildThingsAddUrl, safeHttpUrl, whenText } from './model'

const ICON = `inline-flex min-h-10 min-w-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[10px] leading-none text-slate-700 transition-colors hover:bg-slate-100 active:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-700 dark:active:bg-slate-600 ${FOCUS_RING}`

interface Props {
  event: EventItem
  saved: boolean
  going: boolean
  hidden: boolean
  onToggleSave: (e: EventItem) => void
  onToggleGoing: (e: EventItem) => void
  onToggleHide: (e: EventItem) => void
  /** Hand-added events only: open the edit sheet. */
  onEdit?: ((e: EventItem) => void) | undefined
  /** The list card has its own ★ (always visible): no Salva here. */
  save?: boolean
  className?: string
}

/** (Salva ·) Ci vado · Things · Calendario · Nascondi · Condividi (· Modifica): the open card and the detail panel.
 * The names carry the title, and stay the same when pressed: aria-pressed says the state. */
export function EventActions({
  event: e,
  saved,
  going,
  hidden,
  onToggleSave,
  onToggleGoing,
  onToggleHide,
  onEdit,
  save = true,
  className = '',
}: Props) {
  const [copied, flashCopied] = useFlash(2000)
  const url = safeHttpUrl(e.url)

  // Native share sheet where available (iOS/Android), else copy to clipboard.
  async function share() {
    const text = [e.title, whenText(e, Date.now()), eventPlace(e)].filter(Boolean).join('\n')
    try {
      const outcome = await shareOrCopy(text, {
        title: e.title,
        ...(url ? { url } : {}),
      })
      if (outcome === 'copied') flashCopied()
    } catch {
      // Share sheet dismissed or clipboard blocked: nothing to recover.
    }
  }

  return (
    <div className={`flex flex-wrap items-center justify-between gap-1 ${className}`}>
      {save && (
        <button
          type="button"
          onClick={() => onToggleSave(e)}
          aria-pressed={saved}
          aria-label={`Salva: ${e.title}`}
          title={saved ? 'Togli dai salvati' : 'Salva'}
          className={`${ICON} ${saved ? 'text-amber-700 dark:text-amber-400' : ''}`}
        >
          <StarIcon filled={saved} />
          {saved ? 'Salvato' : 'Salva'}
        </button>
      )}
      <button
        type="button"
        onClick={() => onToggleGoing(e)}
        aria-pressed={going}
        aria-label={`Ci vado: ${e.title}`}
        title={going ? 'Non ci vado più' : 'Ci vado'}
        className={`${ICON} ${going ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
      >
        <CheckCircleIcon filled={going} />
        {going ? 'Ci vai' : 'Ci vado'}
      </button>
      {!SOLO_PAGE && (
        <a
          href={buildThingsAddUrl(e)}
          aria-label={`Aggiungi a Things: ${e.title}`}
          title="Aggiungi a Things"
          className={ICON}
        >
          <ThingsIcon />
          Things
        </a>
      )}
      <button
        type="button"
        onClick={() => void addToCalendar(e)}
        aria-label={`Aggiungi al calendario: ${e.title}`}
        title="Aggiungi al calendario"
        className={ICON}
      >
        <CalendarPlusIcon />
        Calendario
      </button>
      {/* Only tidies up; 👎 is the one that teaches. */}
      <button
        type="button"
        onClick={() => onToggleHide(e)}
        aria-label={`${hidden ? 'Mostra' : 'Nascondi'}: ${e.title}`}
        title={hidden ? 'Mostra' : 'Nascondi: toglie dalla lista, non cambia «Ordina per te»'}
        className={`${ICON} ${hidden ? 'text-(--accent-border)' : ''}`}
      >
        {hidden ? <EyeIcon /> : <EyeOffIcon />}
        {hidden ? 'Mostra' : 'Nascondi'}
      </button>
      <button
        type="button"
        onClick={() => void share()}
        aria-label={`Condividi: ${e.title}`}
        title="Condividi"
        className={ICON}
      >
        {copied ? <CheckIcon /> : <ShareIcon />}
        {copied ? 'Copiato' : 'Condividi'}
      </button>
      {isManual(e) && onEdit && (
        <button
          type="button"
          onClick={() => onEdit(e)}
          aria-label={`Modifica: ${e.title}`}
          title="Modifica"
          className={ICON}
        >
          <PencilIcon />
          Modifica
        </button>
      )}
    </div>
  )
}

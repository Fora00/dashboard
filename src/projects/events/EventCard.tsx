import { memo, useState, type ReactNode } from 'react'
import { useFlash } from '../../lib/useFlash'
import type { EventItem } from './types'
import { FOCUS_RING, FOCUS_RING_INSET } from '../../components/focus'
import { CategoryThumb } from './CategoryThumb'
import { travelLabel } from './travel'
import { EventActions } from './EventActions'
import { InterestButtons, type InterestState } from './InterestButtons'
import { INTEREST_FEEDBACK, interestEffect, type InterestValue } from './interest'
import { EventBadges } from './EventBadges'
import { StarIcon } from './icons'
import { eventImage, eventPlace } from './display'
import { categoryOf, formatInDay, formatRange, isSparseSeries, listingDay, safeHttpUrl, shortDay } from './model'

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

interface Props {
  event: EventItem
  saved: boolean
  going: boolean
  hidden: boolean
  now: number
  /** Previous-visit baseline for the "New" badge (null = none). */
  since?: number | null
  /** Receive the event so the parent can pass one stable callback to every card (memo). */
  onToggleSave: (e: EventItem) => void
  onToggleGoing: (e: EventItem) => void
  onToggleHide: (e: EventItem) => void
  /** The owner's 👍 / 👎 on this event (0 = none) and its toggle. */
  interest?: InterestState
  onInterest?: ((e: EventItem, value: InterestValue) => void) | undefined
  /** Hand-added events only: open the edit sheet. */
  onEdit?: ((e: EventItem) => void) | undefined
  /** Multi-select mode: tapping the card toggles `selected` instead of expanding it. */
  selecting?: boolean
  selected?: boolean
  /** `range` = shift held: select everything between the last pick and this card. */
  onSelect?: ((e: EventItem, range?: boolean) => void) | undefined
  /**
   * Master-detail (lg+): tapping the card shows it in the detail panel
   * (`onActivate`) instead of expanding it inline; `active` = the one shown.
   */
  master?: boolean
  active?: boolean
  onActivate?: ((e: EventItem) => void) | undefined
  /** "Ordina per te" on: why it ranks here ("perché: …"), shown when expanded. */
  why?: string | undefined
  /** The day heading the card sits under ('YYYY-MM-DD'): the date is not repeated, only the time. */
  day?: string | undefined
  /** Extra lines under the place (e.g. the other towns a film plays in). */
  extra?: ReactNode
}

export const EventCard = memo(function EventCard({
  event: e,
  saved,
  going,
  hidden,
  now,
  since = null,
  onToggleSave,
  onToggleGoing,
  onToggleHide,
  interest = 0,
  onInterest,
  onEdit,
  selecting = false,
  selected = false,
  onSelect,
  master = false,
  active = false,
  onActivate,
  why,
  day,
  extra,
}: Props) {
  const [open, setOpen] = useState(false)
  const [imgOk, setImgOk] = useState(true)
  // 👍 / 👎 feedback (EV3): a short ring and "Ranking aggiornato" on the card;
  // a new 👎 first fades the card out, then writes the signal (which hides it).
  const [flash, triggerFlash] = useFlash<'up' | 'down'>(INTEREST_FEEDBACK.flashMs)
  const [leaving, setLeaving] = useState(false)
  const tapInterest = onInterest
    ? (ev: EventItem, value: InterestValue) => {
        const effect = interestEffect(interest, value)
        if (effect === 'cleared') return onInterest(ev, value)
        triggerFlash(effect)
        if (effect === 'up' || reducedMotion()) return onInterest(ev, value)
        setLeaving(true)
        setTimeout(() => {
          onInterest(ev, value)
          setLeaving(false)
        }, INTEREST_FEEDBACK.leaveMs)
      }
    : undefined
  const drive = travelLabel(e)
  const place = eventPlace(e)
  const url = safeHttpUrl(e.url)
  const image = eventImage(e)
  const showImage = image !== null && imgOk
  const series = isSparseSeries(e)
  // In master mode the card never expands (the detail panel shows it all).
  const expanded = open && !master && !selecting
  const highlighted = master && active && !selecting

  return (
    <li
      className={`overflow-hidden rounded-xl border ${
        highlighted
          ? 'border-(color:--accent-border) bg-white ring-1 ring-(color:--accent-border) dark:bg-slate-800/50'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800/50'
      } ${hidden && !leaving ? 'opacity-60' : ''} ${selected ? 'ring-2 ring-(color:--accent-ring)' : ''} ${
        flash === 'up' && !selected ? 'ring-2 ring-emerald-400 dark:ring-emerald-500' : ''
      } ${leaving ? 'translate-x-6 opacity-0' : ''} motion-safe:transition-[opacity,transform] motion-safe:duration-200`}
    >
      <div className="flex items-start">
        <button
          type="button"
          data-event-id={e.id}
          onMouseDown={(ev) => {
            // Shift-click range select must not also select text.
            if (selecting && ev.shiftKey) ev.preventDefault()
          }}
          onClick={(ev) => (selecting ? onSelect?.(e, ev.shiftKey) : master ? onActivate?.(e) : setOpen((v) => !v))}
          {...(selecting
            ? { 'aria-pressed': selected }
            : master
              ? { 'aria-current': highlighted ? ('true' as const) : undefined }
              : { 'aria-expanded': open })}
          className={`block min-h-10 w-full min-w-0 flex-1 text-left transition-colors active:bg-slate-100 dark:active:bg-slate-800 ${FOCUS_RING_INSET}`}
        >
          <div className="flex items-start gap-3 px-3 pt-3 pb-1">
            {selecting && (
              <span
                aria-hidden
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-sm ${
                  selected
                    ? 'border-(color:--accent-border) bg-(color:--accent-selected) text-(color:--accent-fg)'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {selected ? '✓' : ''}
              </span>
            )}
            {showImage ? (
              <img
                src={image}
                alt=""
                loading="lazy"
                decoding="async"
                width={56}
                height={56}
                onError={() => setImgOk(false)}
                className="size-14 shrink-0 rounded-lg bg-slate-100 object-cover dark:bg-slate-700"
              />
            ) : (
              <CategoryThumb category={categoryOf(e)} className="size-14 rounded-lg" />
            )}
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-start justify-between gap-2">
                <span className={`min-w-0 font-semibold leading-snug ${expanded ? '' : 'line-clamp-2'}`}>
                  {e.title}
                </span>
                {going && <span aria-label="Ci vai">✅</span>}
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {day ? formatInDay(e, day) : formatRange(e)}
              </p>
              {place && (
                <p className={`text-xs text-slate-500 dark:text-slate-400 ${expanded ? '' : 'truncate'}`}>
                  {place}
                  {drive && <span className="whitespace-nowrap"> · 🚗 {drive}</span>}
                </p>
              )}
              {extra}
            </div>
          </div>
        </button>
      </div>
      <div className="flex items-center gap-2 pr-1.5 pb-1 pl-3">
        <div className="min-w-0 flex-1">
          <EventBadges event={e} hidden={hidden} now={now} since={since} compact={!expanded} />
        </div>
        {!selecting && (
          <>
            {tapInterest && <InterestButtons event={e} interest={interest} onInterest={tapInterest} variant="inline" />}
            <button
              type="button"
              onClick={() => onToggleSave(e)}
              aria-pressed={saved}
              aria-label={saved ? 'Togli dai salvati' : 'Salva'}
              title={saved ? 'Togli dai salvati' : 'Salva'}
              className={`flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 active:bg-slate-200 dark:hover:bg-slate-700 dark:active:bg-slate-600 ${FOCUS_RING} ${
                saved ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <StarIcon filled={saved} />
            </button>
          </>
        )}
      </div>
      {flash && (
        <p
          role="status"
          className={`mx-3 mb-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            flash === 'up'
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
          }`}
        >
          {flash === 'up' ? '👍' : '👎'} Classifica aggiornata
        </p>
      )}
      {expanded && (
        <div className="space-y-3 border-t border-slate-200 px-4 pt-1 pb-3 dark:border-slate-800">
          <EventActions
            event={e}
            saved={saved}
            going={going}
            hidden={hidden}
            onToggleSave={onToggleSave}
            onToggleGoing={onToggleGoing}
            onToggleHide={onToggleHide}
            onEdit={onEdit}
            save={false}
            className="-mx-2"
          />
          {e.occurrences > 1 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {e.occurrences} date{series ? ` · prossima ≈ ${shortDay(listingDay(e, now))}` : ''}
            </p>
          )}
          {why && <p className="text-xs text-slate-500 italic dark:text-slate-400">{why}</p>}
          {showImage && (
            <img
              src={image}
              alt=""
              loading="lazy"
              className="aspect-video w-full rounded-lg bg-slate-100 object-cover dark:bg-slate-700"
            />
          )}
          {(e.description || e.summary) && (
            <p className="text-sm whitespace-pre-line text-slate-700 dark:text-slate-300">
              {e.description || e.summary}
            </p>
          )}
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener"
              className={`inline-flex min-h-10 items-center text-sm text-(--accent-border) underline ${FOCUS_RING}`}
            >
              Apri la pagina dell’evento ↗
            </a>
          )}
        </div>
      )}
    </li>
  )
})

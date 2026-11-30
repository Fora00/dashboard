import type { KeyboardEventHandler, ReactNode, RefObject } from 'react'

// lg+ layout of the Events page (UI2): filter rail | list | detail panel.
// @container on our own wrapper (never on <main>, see docs/ARCHITECTURE.md);
// the fixed bars and the sheets stay outside it (Events.tsx).

const STICKY =
  'sticky top-[calc(env(safe-area-inset-top)+1rem)] max-h-[calc(100dvh-env(safe-area-inset-top)-2rem)] overflow-y-auto overscroll-contain'

interface EventsWideLayoutProps {
  rail: ReactNode
  controls: ReactNode
  list: ReactNode
  /** Rendered under the list (the custom-events sync card), when there is one. */
  footer?: ReactNode
  detail: ReactNode
  listRef: RefObject<HTMLDivElement | null>
  onListKeyDown: KeyboardEventHandler<HTMLElement>
}

export function EventsWideLayout({
  rail,
  controls,
  list,
  footer,
  detail,
  listRef,
  onListKeyDown,
}: EventsWideLayoutProps) {
  return (
    <div className="@container">
      <div className="grid grid-cols-[12rem_minmax(0,1fr)_18rem] items-start gap-4 @min-[64rem]:grid-cols-[15rem_minmax(0,1fr)_22rem] @min-[64rem]:gap-6">
        <aside aria-label="Filters" className={`${STICKY} pr-1`}>
          {rail}
        </aside>
        {/* Arrow keys / Home / End / Esc move the selection while focus is in
            the list or the panel (never in the search field). */}
        <div ref={listRef} tabIndex={-1} onKeyDown={onListKeyDown} className="min-w-0 focus:outline-none">
          {controls}
          <div className="mt-4">{list}</div>
          {footer && <div className="mt-8">{footer}</div>}
        </div>
        <aside aria-label="Event details" onKeyDown={onListKeyDown} className={STICKY}>
          {detail}
        </aside>
      </div>
    </div>
  )
}

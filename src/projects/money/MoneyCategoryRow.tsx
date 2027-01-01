import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { backTo } from '../../lib/listState'
import { FOCUS_RING } from '../../components/focus'
import { MoneyTxList } from './MoneyTxList'
import type { TxScope } from './txView'
import { ROW } from './moneyStyle'

/**
 * A category row (MO20): tapping it opens the month's transactions for it right below (aria-expanded, tap
 * again closes); the chart button at the end goes to the category's history page (MO14).
 */
export function MoneyCategoryRow(props: {
  category: string
  scope: TxScope
  open: boolean
  onToggle: () => void
  onBudget?: ((category: string) => void) | undefined
  children: ReactNode
}) {
  const listId = useId()
  const row = useRef<HTMLDivElement>(null)
  // Open from the start = the page came back to it (Back, a reload): show it, or it may be below the fold.
  const openAtStart = useRef(props.open)
  useEffect(() => {
    if (openAtStart.current) row.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <>
      <div ref={row} className="flex items-center gap-1">
        <button
          type="button"
          aria-expanded={props.open}
          aria-controls={props.open ? listId : undefined}
          onClick={props.onToggle}
          className={`${ROW} min-w-0 flex-1`}
        >
          {props.children}
        </button>
        <Link
          to={`/soldi/categoria/${encodeURIComponent(props.category)}`}
          state={backTo('Soldi')}
          aria-label={`Storico ${props.category}`}
          title={`Storico ${props.category}`}
          className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${FOCUS_RING}`}
        >
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
            <path d="M3 3v14h14" strokeLinecap="round" />
            <path d="M6 13l3.5-4 3 2.5L17 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
      {props.open && props.onBudget && (
        <div className="mx-2 mb-1 flex justify-end">
          <button
            type="button"
            className="min-h-10 rounded-lg px-3 text-sm font-medium text-slate-600 underline underline-offset-2 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => props.onBudget!(props.category)}
          >
            Budget {props.category}
          </button>
        </div>
      )}
      {props.open && <MoneyTxList id={listId} scope={props.scope} category={props.category} />}
    </>
  )
}

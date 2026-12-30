import { useCallback, useEffect, useRef } from 'react'
import { runSafe } from './runSafe'

/**
 * Save a field while it is being typed: `push` the value on every change and it
 * is written once the typing stops for `delay` ms, on `flush` (call it on blur),
 * and when the field or the page goes away (an iPhone app sent to the
 * background gets no blur). `delay: null` = only those last three.
 */
export function useAutosave<T>(save: (value: T) => Promise<unknown>, delay: number | null = 600) {
  const pending = useRef<{ value: T } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef(save)
  useEffect(() => {
    latest.current = save
  })

  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    pending.current = null
  }, [])

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    const p = pending.current
    pending.current = null
    if (p) void runSafe(() => latest.current(p.value), 'Salvataggio non riuscito')()
  }, [])

  const push = useCallback(
    (value: T) => {
      clearTimeout(timer.current)
      pending.current = { value }
      if (delay !== null) timer.current = setTimeout(flush, delay)
    },
    [delay, flush],
  )

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  return { push, flush, cancel }
}

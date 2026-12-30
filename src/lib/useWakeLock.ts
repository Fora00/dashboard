import { useEffect } from 'react'

/** Keeps the screen on while `on`, where the browser can (iPhone/iPad app: iOS 18.4+); works offline. The system drops
 *  the lock when the app goes to the background, so it is asked again on return. */
export function useWakeLock(on: boolean): void {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let done = false
    const ask = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (done) await next.release()
        else lock = next
      } catch {
        // Refused (low battery…): the screen just behaves as usual.
      }
    }
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      done = true
      document.removeEventListener('visibilitychange', ask)
      void lock?.release().catch(() => {})
    }
  }, [on])
}

import { useEffect, useState } from 'react'
import { subscribeFlash } from '../lib/runSafe'
import { Toast, ToastClose } from './Toast'

// Short error toast for runSafe() failures. Mounted once in Layout.
export function ErrorFlash() {
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => subscribeFlash(setMessage), [])
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 4000)
    return () => clearTimeout(t)
  }, [message])

  if (!message) return null
  return (
    <Toast error>
      <span className="min-w-0">{message}</span>
      <ToastClose onClick={() => setMessage(null)} />
    </Toast>
  )
}

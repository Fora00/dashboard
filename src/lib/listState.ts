import { useState } from 'react'
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'

// Lists keep search and filters in the URL (RV15), and a page opened from one goes back to it as it was.

/** The URL's parameters and a way to change some of them (null or '' removes one), without a new history entry. */
export function useListParams(): [URLSearchParams, (change: Record<string, string | null>) => void] {
  const [params, setParams] = useSearchParams()
  const { state } = useLocation() // kept: it says where Back goes (useBack)
  return [
    params,
    (change) => {
      const next = new URLSearchParams(params)
      for (const [key, value] of Object.entries(change)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      setParams(next, { replace: true, state })
    },
  ]
}

/** The text of a search field: typed locally (the router updates a moment later, which would fight the keyboard),
 *  taken again from the URL when the page is reached by a link or by Back. */
export function useSearchText(fromUrl: string): [string, (text: string) => void] {
  const { key } = useLocation()
  const type = useNavigationType()
  const [text, setText] = useState(fromUrl)
  const [seen, setSeen] = useState(key)
  if (key !== seen) {
    setSeen(key)
    if (type !== 'REPLACE') setText(fromUrl)
  }
  return [text, setText]
}

/** For a <Link state>: the page it opens offers "← label", which is a real Back. */
export const backTo = (label: string) => ({ back: label })

interface Back {
  to: string
  label: string
  onClick?: () => void
}

/** The back link of a detail page: where the reader came from, or `fallback` when opened by address. */
export function useBack(fallback: { to: string; label: string }): Back {
  const { state } = useLocation()
  const navigate = useNavigate()
  const label = (state as { back?: unknown } | null)?.back
  if (typeof label !== 'string') return fallback
  return { to: fallback.to, label, onClick: () => void navigate(-1) }
}

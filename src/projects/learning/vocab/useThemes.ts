import { useEffect, useState } from 'react'
import { loadAllThemes, loadedThemes } from './index'
import type { VocabTheme } from './types'

/** Every theme with its words (the four words chunks, loaded once); `failed`: offline and never downloaded. */
export function useThemes(on = true): { themes: VocabTheme[] | undefined; failed: boolean } {
  const [themes, setThemes] = useState<VocabTheme[] | undefined>(loadedThemes)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (themes || !on) return
    let live = true
    void loadAllThemes()
      .then((t) => live && setThemes(t))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [themes, on])
  return { themes, failed }
}

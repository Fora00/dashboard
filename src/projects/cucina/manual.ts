import type { CucinaManualCard, ManualCategory } from '../../lib/db'
import { foodById } from './foods'
import { normalize } from './normalize'

// The Manuale (CU21): categories and search, pure.

export const MANUAL_CATEGORIES: readonly { id: ManualCategory; label: string; emoji: string }[] = [
  { id: 'pulizia', label: 'Pulizia', emoji: '🧼' },
  { id: 'conservazione', label: 'Conservazione', emoji: '🧊' },
  { id: 'organizzazione', label: 'Organizzazione', emoji: '🗂️' },
  { id: 'altro', label: 'Altro', emoji: '📌' },
]

export function manualCategory(id: string) {
  return MANUAL_CATEGORIES.find((c) => c.id === id) ?? MANUAL_CATEGORIES[MANUAL_CATEGORIES.length - 1]!
}

/** Every word typed is in the title, the text or the food's name; title order. */
export function filterCards(
  cards: readonly CucinaManualCard[],
  query: string,
  category: ManualCategory | null,
): CucinaManualCard[] {
  const wanted = normalize(query).split(' ').filter(Boolean)
  return cards
    .filter((c) => {
      if (category && manualCategory(c.category).id !== category) return false
      const food = c.foodId ? foodById(c.foodId) : undefined
      const text = normalize(`${c.title} ${c.body} ${food?.name ?? ''}`)
      return wanted.every((w) => text.includes(w))
    })
    .sort((a, b) => a.title.localeCompare(b.title, 'it'))
}

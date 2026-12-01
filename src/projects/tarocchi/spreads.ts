import { CARD_COUNT } from './cards'

// Spreads (stese) and the draw. Pure: the page and the tests share them.

export type SpreadId = 'one' | 'three' | 'yesno' | 'celtic'

export interface SpreadPosition {
  label: string
  hint: string
}

export interface Spread {
  id: SpreadId
  name: string
  positions: readonly SpreadPosition[]
}

export const SPREADS: readonly Spread[] = [
  {
    id: 'one',
    name: 'Una carta',
    positions: [{ label: 'Il messaggio', hint: 'Cosa ti dice la carta, oggi o sulla domanda.' }],
  },
  {
    id: 'three',
    name: 'Tre carte',
    positions: [
      { label: 'Passato', hint: 'Da dove arriva la situazione.' },
      { label: 'Presente', hint: 'Dove sei adesso.' },
      { label: 'Futuro', hint: 'Dove porta la strada, se non cambia niente.' },
    ],
  },
  {
    id: 'yesno',
    name: 'Sì o no',
    positions: [{ label: 'La risposta', hint: 'Una domanda secca, una carta.' }],
  },
  {
    id: 'celtic',
    name: 'Croce celtica',
    positions: [
      { label: '1 · La situazione', hint: 'Il cuore della domanda.' },
      { label: '2 · L’ostacolo', hint: 'Cosa incrocia la situazione: sfida o aiuto.' },
      { label: '3 · Le radici', hint: 'Le basi profonde, spesso inconsce.' },
      { label: '4 · Il passato recente', hint: 'Cosa si sta allontanando.' },
      { label: '5 · L’obiettivo', hint: 'Cosa speri, o il meglio possibile.' },
      { label: '6 · Il futuro prossimo', hint: 'Cosa sta arrivando.' },
      { label: '7 · Tu', hint: 'Il tuo atteggiamento.' },
      { label: '8 · L’ambiente', hint: 'Le persone e le influenze intorno a te.' },
      { label: '9 · Speranze e paure', hint: 'Ciò che desideri e temi, spesso insieme.' },
      { label: '10 · L’esito', hint: 'Dove porta tutto questo.' },
    ],
  },
]

export const DEFAULT_SPREAD: SpreadId = 'one'
export const MAX_CARDS = 10

export function spreadById(id: string): Spread {
  return SPREADS.find((s) => s.id === id) ?? SPREADS[0]!
}

/** A uniform float in [0, 1) from the crypto RNG. */
export function cryptoRandom(): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0]! / 2 ** 32
}

export interface Draw {
  cards: number[]
  reversed: boolean[]
}

/**
 * Shuffle the 22 cards (Fisher-Yates), turn each one with probability 1/2,
 * deal as many as the spread has positions. `random` is injectable for tests.
 */
export function drawCards(spread: Spread, random: () => number = cryptoRandom): Draw {
  const deck = Array.from({ length: CARD_COUNT }, (_, i) => i)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  const cards = deck.slice(0, spread.positions.length)
  return { cards, reversed: cards.map(() => random() < 0.5) }
}

/** How often each card came out across readings, most frequent first (ties: card order). */
export function cardFrequency(readings: readonly { cards: readonly number[] }[]): { card: number; count: number }[] {
  const counts = new Map<number, number>()
  for (const r of readings) for (const c of r.cards) counts.set(c, (counts.get(c) ?? 0) + 1)
  return [...counts].map(([card, count]) => ({ card, count })).sort((a, b) => b.count - a.count || a.card - b.card)
}

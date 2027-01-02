import { formatDate, parseDayKey } from '../../lib/dates'
import type { BoardGame } from '../../lib/db'

/** "3 gen 2026", from a day or a day with its time. */
export const dayText = (at: string) =>
  formatDate(parseDayKey(at.slice(0, 10)).getTime(), { day: 'numeric', month: 'short', year: 'numeric' }, 'it-IT')

export const countText = (n: number) => (n === 1 ? '1 partita' : `${n} partite`)

/** Up to one decimal, the Italian way: "4,5". */
export const decimal = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })

const range = (a: number | null, b: number | null) => (a && b && a !== b ? `${a}–${b}` : String(a ?? b ?? ''))

/** What the box says: "1–4 giocatori, 60–90 min". */
export function boxText(g: BoardGame): string {
  const players = range(g.minPlayers, g.maxPlayers)
  const minutes = range(g.minMinutes, g.maxMinutes)
  return [players && `${players} ${players === '1' ? 'giocatore' : 'giocatori'}`, minutes && `${minutes} min`]
    .filter(Boolean)
    .join(', ')
}

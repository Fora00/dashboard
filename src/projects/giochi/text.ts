import { formatDate, parseDayKey } from '../../lib/dates'

/** "3 gen 2026", from a day or a day with its time. */
export const dayText = (at: string) =>
  formatDate(parseDayKey(at.slice(0, 10)).getTime(), { day: 'numeric', month: 'short', year: 'numeric' }, 'it-IT')

export const countText = (n: number) => (n === 1 ? '1 partita' : `${n} partite`)

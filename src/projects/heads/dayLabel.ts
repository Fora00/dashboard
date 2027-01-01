import { parseDayKey } from '../../lib/dates'

export const dayLabel = (day: string): string =>
  parseDayKey(day).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })

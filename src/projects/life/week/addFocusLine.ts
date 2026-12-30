import { db } from '../../../lib/db'
import { addDayFocus, addFocus } from '../../../lib/lifeSync'
import { planDayFocusLines, type FocusSection } from '../dayFocusPlan'
import { LIFE_CAPS } from '../model'

// The adders behind AddLine: true when the line was stored, else why it was not.

const FULL: Record<FocusSection, string> = {
  focus: `Ci sono già ${LIFE_CAPS.dayFocus} righe di focus (contano anche quelle annullate).`,
  urgent: `Ci sono già ${LIFE_CAPS.dayFocusUrgent} urgenze.`,
  late: `Ci sono già ${LIFE_CAPS.dayFocusLate} righe in ritardo.`,
}

export async function addDayLine(day: string, title: string): Promise<true | string> {
  const [line] = planDayFocusLines(await db.lifeDayFocus.where('day').equals(day).toArray(), [title])
  if (!line) return 'Scrivi qualcosa dopo il segno.'
  if (line.status === 'present') return 'C’è già.'
  if (line.status === 'full') return FULL[line.section]
  return (await addDayFocus(day, [title])) > 0 || 'Non aggiunta: riprova.'
}

export async function addFocusLine(week: string, title: string): Promise<true | string> {
  return (await addFocus(week, title)) || `Non aggiunto: c’è già, oppure i focus sono già ${LIFE_CAPS.focus}.`
}

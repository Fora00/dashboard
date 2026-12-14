// The words of an automatic habit (habitAutomatic.ts) for today: what the data
// says so far, in place of the tap hints. Pure.

import type { Habit } from '../../lib/db'
import type { HabitDaysData } from './habitDaysData'
import { isAutomaticOn } from './habitAutomatic'
import { partialDayExtensions } from './habitMeasure'
import { mealMinOf } from './habitMealDiary'
import { shiftDayKey } from './habitStats'

const ext = (n: number) => `${n} estension${n === 1 ? 'e' : 'i'}`

/** "Oggi finora 3 estensioni · ieri 2 estensioni" / "Oggi: segnata dal diario". Empty string before the switch. */
export function automaticTodayLine(
  habit: Habit,
  data: Pick<HabitDaysData, 'states' | 'slips' | 'appsByWeek'>,
  today: string,
): string {
  if (!isAutomaticOn(habit, today)) return ''
  const states = data.states.get(habit.id)
  if (habit.measure === 'meal-diary') {
    const st = states?.get(today)
    return st ? 'Oggi: segnata dal diario.' : `Oggi: ancora meno di ${mealMinOf(habit)} voci nel diario.`
  }
  const parts: string[] = []
  const soFar = partialDayExtensions(habit.measureLimits ?? [], data.appsByWeek.screen, today)
  parts.push(soFar === null ? 'Oggi: si segna a giornata finita.' : `Oggi finora ${ext(soFar)}.`)
  const yesterday = shiftDayKey(today, -1)
  if (isAutomaticOn(habit, yesterday)) {
    const st = states?.get(yesterday)
    const n = data.slips.get(habit.id)?.get(yesterday) ?? 0
    parts.push(
      st === undefined ? 'Ieri: non ancora misurato.' : n > 0 ? `Ieri ${ext(n)}.` : 'Ieri: nessuna estensione.',
    )
  }
  return parts.join(' ')
}

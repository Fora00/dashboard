// The words of an automatic habit (habitAutomatic.ts) for today: what the data
// says so far, in place of the tap hints. Pure.

import type { Habit, HabitDayState } from '../../lib/db'
import type { HabitDaysData } from './habitDaysData'
import { isAutomaticOn } from './habitAutomatic'
import { partialDayExtensions } from './habitMeasure'
import { mealMinOf } from './habitMealDiary'
import { autoDayCount } from './habitAutoDays'
import { countUnit, mealPieno, minimoMeal } from './habitLevels'
import { shiftDayKey } from './habitStats'
import { dataLabel, dayText } from '../money/dataDate'

const ext = (n: number) => `${n} estension${n === 1 ? 'e' : 'i'}`

/** "dati fino al 3 gen" when yesterday's data is still missing ('unverified' days, habitAppLimitsDays.ts); else undefined. */
export function dataUntilText(states: ReadonlyMap<string, HabitDayState>, today: string): string | undefined {
  let day = shiftDayKey(today, -1)
  if (states.get(day) !== 'unverified') return undefined
  while (states.get(day) === 'unverified') day = shiftDayKey(day, -1)
  return `dati fino al ${dayText(day, today)}`
}

/** Today's counts have not come from the Mac yet: said as such, never as 0. Null when they have. The days file
 *  carries today as soon as it is made (chats: every day, 0 included). */
function notArrived(autoDays: HabitDaysData['autoDays'] | undefined, today: string): string | null {
  if (autoDays?.has(today)) return null
  let newest = ''
  for (const day of autoDays?.keys() ?? []) if (day <= today && day > newest) newest = day
  return `Oggi: dati non ancora arrivati dal Mac${newest ? ` (${dataLabel(newest, today)})` : ''}.`
}

/** "Oggi finora 3 estensioni · ieri 2 estensioni" / "Oggi: segnata dal diario". Empty string before the switch. */
export function automaticTodayLine(
  habit: Habit,
  data: Pick<HabitDaysData, 'states' | 'slips' | 'appsByWeek'> & Partial<Pick<HabitDaysData, 'autoDays'>>,
  today: string,
): string {
  if (!isAutomaticOn(habit, today)) return ''
  const states = data.states.get(habit.id)
  const until = states && dataUntilText(states, today)
  if (habit.measure === 'meal-diary') {
    const st = states?.get(today)
    return st ? 'Oggi: segnata dal diario.' : `Oggi: ancora meno di ${mealMinOf(habit)} pasti nel diario.`
  }
  if (habit.measure === 'sessions') {
    const none = notArrived(data.autoDays, today)
    if (none) return none
    // HB-AUTO2: today counts as soon as a session is in Notion.
    const n = autoDayCount(habit, data.autoDays?.get(today))
    return n > 0 ? `Oggi ${n} ${countUnit('sessions', n)} in Notion.` : 'Oggi: ancora nessuna sessione in Notion.'
  }
  if (habit.measure === 'chat-reach') {
    const none = notArrived(data.autoDays, today)
    if (none) return none
    // HB-AUTO2: today's count is partial (it only grows); the day is marked once it reaches the Minimo.
    const n = autoDayCount(habit, data.autoDays?.get(today))
    const min = minimoMeal(habit)
    const levels = `${min !== null ? `Minimo ${min}, ` : ''}Pieno ${mealPieno(habit)}`
    return `Oggi finora ${n} ${countUnit('chat-reach', n)} (${levels}).`
  }
  const parts: string[] = []
  const soFar = partialDayExtensions(habit.measureLimits ?? [], data.appsByWeek.screen, today)
  parts.push(soFar === null ? 'Oggi: si segna a giornata finita.' : `Oggi finora ${ext(soFar)}.`)
  const yesterday = shiftDayKey(today, -1)
  if (isAutomaticOn(habit, yesterday)) {
    const st = states?.get(yesterday)
    const n = data.slips.get(habit.id)?.get(yesterday) ?? 0
    parts.push(
      st === undefined || st === 'unverified'
        ? `Ieri: non ancora misurato${until ? ` (${until})` : ''}.`
        : n > 0
          ? `Ieri ${ext(n)}.`
          : 'Ieri: nessuna estensione.',
    )
  }
  return parts.join(' ')
}

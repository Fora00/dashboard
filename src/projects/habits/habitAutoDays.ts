// The automatic day marks of the HB-AUTO2 habits (owner 14/12/2026; see
// habitAutomatic.ts), from the per-day counts in life_auto_days:
// - 'sessions' (🧗 / 🏃): the sessions of the habit's sport (measureSport)
//   done in Notion that day. Pieno 1: one session = done, 2+ = Over with the
//   count as amount; no session = unmarked. Today counts as soon as a session
//   is there.
// - 'chat-reach' (💬): the people reached in 1:1 chats that day. Pieno =
//   measureMealMin people (default 4), Minimo = minimo (default 2), more = Over
//   with the people as amount. Today's count is partial (it only grows): the
//   day is marked as soon as it reaches the Minimo.
// The rule from a count to a mark is habitCountDays.ts (shared with the meal
// diary). Only automatic days (habitAutomatic.ts isAutomaticOn: the measure
// valid that day, from its version) get marks: before a habit is switched,
// nothing is added and its hand checks stand. Only days inside the habit's
// life (start to end, never after today). Pure.

import type { Habit, HabitCheck, LifeAutoDayData } from '../../lib/db'
import { automaticFrom, isAutomaticOn } from './habitAutomatic'
import { countDayCheck } from './habitCountDays'
import { mealPieno, minimoMeal } from './habitLevels'
import { habitEndDay, habitStartDay } from './habitStore'
import { everHad, habitOn } from './habitVersions'

/** True for a habit marked from life_auto_days (sessions in Notion, people reached in the chats). */
export function isAutoDaysMeasure(h: Pick<Habit, 'measure'>): boolean {
  return h.measure === 'sessions' || h.measure === 'chat-reach'
}

/** The day's count for a habit's rules: sessions of its sport, or people reached; 0 when the day has none. */
export function autoDayCount(
  rules: Pick<Habit, 'measure' | 'measureSport'>,
  data: LifeAutoDayData | undefined,
): number {
  if (!data) return 0
  if (rules.measure === 'chat-reach') return data.reach ?? 0
  if (rules.measure === 'sessions') return rules.measureSport ? (data[rules.measureSport] ?? 0) : 0
  return 0
}

/** The last day the file carries for a habit's count, up to today: the day it was made (it always sends that day,
 *  0 included), so the days before it are known and it was still growing. '' without data. */
export function dataDay(
  rules: Pick<Habit, 'measure' | 'measureSport'>,
  days: ReadonlyMap<string, LifeAutoDayData> | undefined,
  today: string,
): string {
  const key = rules.measure === 'chat-reach' ? 'reach' : rules.measureSport
  let last = ''
  if (key && days) for (const [day, d] of days) if (day <= today && day > last && d[key] !== undefined) last = day
  return last
}

/** True on a day of a sessions habit (🧗 🏃) Notion has said nothing about yet: a hand tick counts there until the
 *  Mac's data arrives, then the data wins (RV9, owner 2026-12-27). Never ahead of today. */
export function isProvisionalDay(
  habit: Pick<Habit, 'measure' | 'measureSport'>,
  day: string,
  days: ReadonlyMap<string, LifeAutoDayData> | undefined,
  today: string,
): boolean {
  if (day > today || !isAutomaticOn(habit, day)) return false
  const rules = habitOn(habit, day)
  return rules.measure === 'sessions' && day >= dataDay(rules, days, today) && autoDayCount(rules, days?.get(day)) === 0
}

/** One synthetic check per sessions / chat-reach habit and automatic day whose count reaches its Minimo. */
export function autoDaysChecks(
  habits: readonly Habit[],
  days: ReadonlyMap<string, LifeAutoDayData>,
  today: string,
): HabitCheck[] {
  const out: HabitCheck[] = []
  if (days.size === 0) return out
  for (const h of habits) {
    if (!everHad(h, isAutoDaysMeasure)) continue
    const startDay = habitStartDay(h)
    const from = automaticFrom('sessions')!
    const start = startDay > from ? startDay : from
    const end = habitEndDay(h)
    const last = end !== undefined && end < today ? end : today
    for (const [day, data] of days) {
      if (day < start || day > last) continue
      const rules = habitOn(h, day)
      if (!isAutoDaysMeasure(rules) || !isAutomaticOn(h, day)) continue
      const mark = countDayCheck(
        rules.measure === 'sessions' ? 'sessions' : 'chat-reach',
        h.id,
        day,
        autoDayCount(rules, data),
        mealPieno(rules),
        minimoMeal(rules),
      )
      if (mark) out.push(mark)
    }
  }
  return out
}

/** The people reached over a period (chat-reach exports): the sum of the days from `from` to `to`. */
export function reachTotal(days: ReadonlyMap<string, LifeAutoDayData>, from: string, to: string): number {
  let total = 0
  for (const [day, d] of days) if (day >= from && day <= to) total += d.reach ?? 0
  return total
}

/** The detail line of a sessions / chat-reach habit (its levels in words); '' for other measures. */
export function autoDaysLine(h: Pick<Habit, 'measure' | 'measureSport' | 'measureMealMin' | 'minimo'>): string {
  if (h.measure === 'sessions')
    return `${h.measureSport === 'run' ? '🏃 Corsa' : '🧗 Arrampicata'} da Notion: una sessione fatta = fatto, 2 o più = Over. Senza sessioni il giorno resta vuoto (non fatto); per una pausa usa 🏖 Vacanza o pausa.`
  if (h.measure === 'chat-reach') {
    const min = minimoMeal(h)
    return `💬 Chat: ${min !== null ? `Minimo ${min} ${min === 1 ? 'persona' : 'persone'}, ` : ''}Pieno ${mealPieno(h)}, di più = Over. Conta chi cerchi tu in una chat ferma da almeno 24 ore (solo quante persone, mai chi).`
  }
  return ''
}

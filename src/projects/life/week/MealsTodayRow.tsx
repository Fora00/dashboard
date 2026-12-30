import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { dayTotals } from '../../meal-diary/nutrition'
import { LinkRow } from './LinkRow'

/** A day's meals (today's) as one line; a tap opens the diary, also to write the first one. */
export function MealsTodayRow({ day, title = '🍽️ Pasti di oggi' }: { day: string; title?: string }) {
  const meals = useLiveQuery(() => db.meals.where('day').equals(day).toArray(), [day])
  if (!meals) return null
  const t = dayTotals(meals)
  const count = `${meals.length} voc${meals.length === 1 ? 'e' : 'i'}`
  const kcal = t.counted > 0 && `${t.approximate ? '≈ ' : ''}${Math.round(t.kcal)} kcal`
  const summary = meals.length === 0 ? 'ancora niente' : [kcal, count].filter(Boolean).join(' · ')
  return <LinkRow project="meal-diary" title={title} summary={summary} />
}

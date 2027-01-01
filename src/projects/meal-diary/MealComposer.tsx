import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { CucinaRecipe, MealEntry, MealKind } from '../../lib/db'
import { addMeal, MAX_TEXT_LENGTH } from '../../lib/mealDiarySync'
import { dayKey, parseDayKey } from '../../lib/dates'
import { Button } from '../../components/Button'
import { Chip } from '../../components/Chip'
import { INPUT } from '../../components/field'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { MoodPicker, WeighedToggle } from './MealParts'
import { pastNumbers, recipePortions, similarLines, usualLines } from './mealPast'
import { MACRO_EMOJI } from './nutrition'
import { MEALS, dayLabel, defaultMeal } from './model'

/** The likely meal for this hour, worked out again when the app comes back to the front. */
function useLikelyMeal(): MealKind {
  const [meal, setMeal] = useState(() => defaultMeal(new Date().getHours()))
  useEffect(() => {
    const refresh = () => setMeal(defaultMeal(new Date().getHours()))
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return meal
}

/** After this long out of sight a day picked before is forgotten: the next meal is today's again. */
const FORGET_DAY_MS = 10 * 60 * 1000

/** The day tapped, null = today (so the page left open overnight never logs on yesterday). */
function usePickedDay() {
  const [picked, setPicked] = useState<string | null>(null)
  useEffect(() => {
    let hiddenAt: number | null = null
    const onChange = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt !== null && Date.now() - hiddenAt >= FORGET_DAY_MS) setPicked(null)
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return [picked, setPicked] as const
}

/**
 * Writing a meal: one line and Aggiungi (the meal is already the likely one for the hour). Day, by eye / weighed and
 * mood are a small row below, touched only when needed. Under the line, while typing (RV5): the calories it will take
 * from the same line written before, past lines to tap and one portion of a recipe it names.
 */
export function MealComposer({
  today,
  now,
  entries,
  recipes,
}: {
  today: string
  now: Date
  entries: readonly MealEntry[]
  recipes: readonly CucinaRecipe[]
}) {
  const [picked, setPicked] = usePickedDay()
  const day = picked ?? today
  const noon = parseDayKey(today)
  const yesterday = dayKey(new Date(noon.getFullYear(), noon.getMonth(), noon.getDate() - 1))
  const other = day !== today && day !== yesterday
  const [pickDay, setPickDay] = useState(false)
  const likely = useLikelyMeal()
  // A tapped meal stays for the day it was tapped on; otherwise it follows the hour.
  const [tapped, setTapped] = useState<{ meal: MealKind; on: string } | null>(null)
  const meal = tapped?.on === today ? tapped.meal : likely
  const [text, setText] = useState('')
  // Sticky across entries: you tend to weigh (or not) a whole cooking session.
  const [weighed, setWeighed] = useState(false)
  // Not sticky: a mood belongs to one meal, so it resets after each one.
  const [mood, setMood] = useState<number | null>(null)

  const same = useMemo(() => pastNumbers(text, entries), [text, entries])
  const empty = !text.trim()
  // Nothing typed yet: the usual lines of this meal; then the past ones like what is typed.
  const similar = useMemo(
    () => (empty ? usualLines(meal, day, entries) : similarLines(text, entries)),
    [empty, meal, day, text, entries],
  )
  const portions = useMemo(() => recipePortions(text, recipes), [text, recipes])
  const [portionId, setPortionId] = useState<string | null>(null)
  const portion = portions.find((p) => p.id === portionId)
  const numbers = portion?.numbers ?? same

  async function add(e: FormEvent) {
    e.preventDefault()
    if (await addMeal(day, meal, text, { weighed, mood, ...(numbers ? { nutrition: numbers } : {}) })) {
      setText('')
      setPortionId(null)
      setMood(null)
    }
  }

  return (
    <form onSubmit={add} className="mb-6 space-y-2">
      <SegmentedTabs
        label="Pasto"
        kind="choice"
        className="flex gap-1 rounded-xl bg-slate-100 p-1 *:px-1 sm:max-w-md dark:bg-slate-800"
        options={MEALS.map((m) => ({ id: m.id, label: m.label }))}
        value={meal}
        onChange={(m) => setTapped({ meal: m, on: today })}
      />
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Cosa hai mangiato"
          placeholder="100g pasta al pesto rosso"
          maxLength={MAX_TEXT_LENGTH}
          autoComplete="off"
          enterKeyHint="done"
          className={`${INPUT} min-w-0 flex-1 ${day === today ? '' : '!border-amber-500'}`}
        />
        <Button type="submit" disabled={!text.trim()}>
          Aggiungi
        </Button>
      </div>
      {(numbers || similar.length > 0 || portions.length > 0) && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={empty ? 'I soliti' : 'Suggerimenti'}
          data-testid="meal-hints"
        >
          {empty && <span className="text-xs text-slate-600 dark:text-slate-300">I soliti:</span>}
          {numbers && (
            <span className="text-xs text-slate-600 tabular-nums dark:text-slate-300" role="status">
              {MACRO_EMOJI.kcal} ≈ {numbers.kcal} {portion ? '' : 'come l’altra volta'}
            </span>
          )}
          {portions.map((p) => (
            <Chip key={p.id} active={p.id === portionId} onClick={() => setPortionId(p.id === portionId ? null : p.id)}>
              ≈ 1 porzione di {p.name}
            </Chip>
          ))}
          {similar.map((line) => (
            <Chip key={line} active={false} onClick={() => setText(line)}>
              {line}
            </Chip>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-2" role="group" aria-label="Giorno del pasto">
          <Chip
            active={day === today}
            onClick={() => {
              setPicked(null)
              setPickDay(false)
            }}
          >
            Oggi
          </Chip>
          <Chip
            active={day === yesterday}
            onClick={() => {
              setPicked(yesterday)
              setPickDay(false)
            }}
          >
            Ieri
          </Chip>
          <Chip active={other} aria-expanded={pickDay} onClick={() => setPickDay(!pickDay)}>
            {other ? dayLabel(day, now) : 'Altro giorno'}
          </Chip>
        </div>
        <WeighedToggle weighed={weighed} onChange={setWeighed} />
        <MoodPicker mood={mood} onChange={setMood} />
        {pickDay && (
          <input
            type="date"
            aria-label="Giorno"
            value={day}
            max={today}
            onChange={(e) => setPicked(e.target.value && e.target.value !== today ? e.target.value : null)}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800"
          />
        )}
      </div>
    </form>
  )
}

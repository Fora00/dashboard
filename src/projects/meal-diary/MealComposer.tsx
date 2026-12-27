import { useEffect, useState, type FormEvent } from 'react'
import type { MealKind } from '../../lib/db'
import { addMeal, MAX_TEXT_LENGTH } from '../../lib/mealDiarySync'
import { Button } from '../../components/Button'
import { INPUT } from '../../components/field'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { MoodPicker, WeighedToggle } from './MealParts'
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

/**
 * Writing a meal: one line and Aggiungi (the meal is already the likely one for the hour). Day, by eye / weighed and
 * mood are a small row below, touched only when needed.
 */
export function MealComposer({ today, now }: { today: string; now: Date }) {
  // null = today, so the page left open overnight never logs on yesterday.
  const [picked, setPicked] = useState<string | null>(null)
  const day = picked ?? today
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

  async function add(e: FormEvent) {
    e.preventDefault()
    if (await addMeal(day, meal, text, { weighed, mood })) {
      setText('')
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
          className={`${INPUT} min-w-0 flex-1`}
        />
        <Button type="submit" disabled={!text.trim()}>
          Aggiungi
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          aria-expanded={pickDay}
          aria-label={`Giorno: ${dayLabel(day, now)}`}
          onClick={() => setPickDay(!pickDay)}
          className="px-3"
        >
          {dayLabel(day, now)} {pickDay ? '▴' : '▾'}
        </Button>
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

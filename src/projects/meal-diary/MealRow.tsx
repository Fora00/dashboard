import { useState } from 'react'
import type { MealEntry } from '../../lib/db'
import { MAX_TEXT_LENGTH, updateMeal } from '../../lib/mealDiarySync'
import { Button } from '../../components/Button'
import { INPUT } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { MoodPicker, WeighedToggle } from './MealParts'
import { toForm, toNutrition } from './mealFormat'
import { mealMeta } from './model'
import { moodFace } from './mood'
import { MACRO_EMOJI } from './nutrition'
import { NutritionFields } from './NutritionFields'

/** One entry: the text and its calories (⚖️ only when weighed). A tap opens it: macros, edit, Elimina. */
export function MealRow({ entry, onDelete }: { entry: MealEntry; onDelete: (e: MealEntry) => void }) {
  const [open, setOpen] = useState(false)
  const meal = mealMeta(entry.meal)
  return (
    <li className="flex items-start gap-3 px-4 py-1.5">
      <span className="mt-2 shrink-0 text-lg leading-none" title={meal.label} aria-label={meal.label}>
        {meal.emoji}
      </span>
      {open ? (
        <EditForm entry={entry} onClose={() => setOpen(false)} onDelete={() => onDelete(entry)} />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Apri ${entry.text}`}
          className={`flex min-h-10 min-w-0 flex-1 items-start gap-3 rounded-lg py-2 text-left text-sm ${FOCUS_RING}`}
        >
          <span className="min-w-0 flex-1 break-words">
            {entry.text}
            {entry.weighed && (
              <span title="Pesato" aria-label="pesato">
                {' ⚖️'}
              </span>
            )}
            {moodFace(entry.mood) && ` ${moodFace(entry.mood)}`}
          </span>
          {entry.kcal !== null && (
            <span
              className="shrink-0 text-xs leading-5 text-slate-500 tabular-nums dark:text-slate-400"
              title={entry.estimated ? 'Stima dell’AI' : undefined}
            >
              {MACRO_EMOJI.kcal} {entry.estimated ? '≈ ' : ''}
              {entry.kcal}
            </span>
          )}
        </button>
      )}
    </li>
  )
}

function EditForm({ entry, onClose, onDelete }: { entry: MealEntry; onClose: () => void; onDelete: () => void }) {
  const [text, setText] = useState(entry.text)
  const [weighed, setWeighed] = useState(entry.weighed === true)
  const [mood, setMood] = useState<number | null>(entry.mood ?? null)
  const [nutrition, setNutrition] = useState(() => toForm(entry))
  async function save() {
    await updateMeal(entry, { text, weighed, mood, nutrition: toNutrition(nutrition) })
    onClose()
  }
  return (
    <form
      className="min-w-0 flex-1 space-y-3 py-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label={`Modifica ${entry.text}`}
        maxLength={MAX_TEXT_LENGTH}
        className={INPUT}
      />
      <NutritionFields value={nutrition} onChange={setNutrition} />
      <div className="flex flex-wrap gap-2">
        <WeighedToggle weighed={weighed} onChange={setWeighed} />
        <MoodPicker mood={mood} onChange={setMood} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!text.trim()}>
          Salva
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Annulla
        </Button>
        <Button type="button" variant="danger" className="ml-auto" onClick={onDelete}>
          Elimina
        </Button>
      </div>
    </form>
  )
}

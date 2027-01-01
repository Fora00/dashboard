import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CucinaRecipe, MealEntry } from '../../lib/db'
import { MAX_TEXT_LENGTH, updateMeal } from '../../lib/mealDiarySync'
import { Button } from '../../components/Button'
import { INPUT } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { useToday } from '../../lib/useToday'
import { backTo } from '../../lib/listState'
import { courseOf } from '../cucina/recipes'
import { MoodPicker, WeighedToggle } from './MealParts'
import { toMealForm, touchedFields, type MealForm } from './mealFormat'
import { MEALS, mealMeta } from './model'
import { moodFace } from './mood'
import { MACRO_EMOJI } from './nutrition'
import { NutritionFields } from './NutritionFields'

/** One entry: the text and its calories (⚖️ only when weighed). A tap opens it: macros, edit, Elimina.
 *  A dish of the Ricettario named in the text shows its course of the Menu and links to the recipe (CU14). */
export function MealRow({
  entry,
  recipes,
  onDelete,
}: {
  entry: MealEntry
  recipes: CucinaRecipe[]
  onDelete: (e: MealEntry) => void
}) {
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
          {entry.kcal === null ? (
            <span className="shrink-0 text-xs leading-5 text-amber-700 dark:text-amber-300">senza calorie</span>
          ) : (
            <span
              className="shrink-0 text-xs leading-5 text-slate-500 tabular-nums dark:text-slate-400"
              title={entry.estimated ? 'Stima' : undefined}
            >
              {MACRO_EMOJI.kcal} {entry.estimated ? '≈ ' : ''}
              {entry.kcal}
            </span>
          )}
        </button>
      )}
      {!open &&
        recipes.map((r) => (
          <Link
            key={r.id}
            to={`/cucina/ricettario/${r.id}`}
            state={backTo('Meal Diary')}
            aria-label={`${courseOf(r.course).label}: apri la ricetta ${r.name}`}
            title={`${courseOf(r.course).label}: ${r.name}`}
            data-testid="meal-recipe"
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg text-lg ${FOCUS_RING}`}
          >
            {courseOf(r.course).emoji}
          </Link>
        ))}
    </li>
  )
}

function EditForm({ entry, onClose, onDelete }: { entry: MealEntry; onClose: () => void; onDelete: () => void }) {
  // As it was when opened: `entry` is live and may change under the form.
  const [before] = useState(() => toMealForm(entry))
  const [form, setForm] = useState(before)
  const set = (patch: Partial<MealForm>) => setForm((f) => ({ ...f, ...patch }))
  const today = useToday()
  async function save() {
    await updateMeal(entry, touchedFields(before, form))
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
        value={form.text}
        onChange={(e) => set({ text: e.target.value })}
        aria-label={`Modifica ${entry.text}`}
        maxLength={MAX_TEXT_LENGTH}
        className={INPUT}
      />
      <SegmentedTabs
        label="Pasto della voce"
        kind="choice"
        className="flex gap-1 rounded-xl bg-slate-100 p-1 *:px-1 sm:max-w-md dark:bg-slate-800"
        options={MEALS.map((m) => ({ id: m.id, label: m.label }))}
        value={form.meal}
        onChange={(meal) => set({ meal })}
      />
      <input
        type="date"
        aria-label="Giorno della voce"
        value={form.day}
        max={before.day > today ? before.day : today}
        onChange={(e) => e.target.value && set({ day: e.target.value })}
        className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800"
      />
      <NutritionFields value={form.nutrition} onChange={(nutrition) => set({ nutrition })} />
      <div className="flex flex-wrap gap-2">
        <WeighedToggle weighed={form.weighed} onChange={(weighed) => set({ weighed })} />
        <MoodPicker mood={form.mood} onChange={(mood) => set({ mood })} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!form.text.trim()}>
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

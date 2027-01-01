import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { DATE, INPUT, SELECT, TEXTAREA } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { BackLink, PageHeader } from '../../components/PageHeader'
import { Snackbar } from '../../components/Snackbar'
import { Switch } from '../../components/Switch'
import { MUTED } from '../../components/text'
import { confirm } from '../../lib/confirm'
import { addToShopping, otherId, removeFromPantry, restorePantryItem } from '../../lib/cucinaPantrySync'
import {
  addCook,
  deleteRecipe,
  MAX_INGREDIENTS,
  MAX_RECIPE_NAME,
  MAX_RECIPE_NOTE,
  MAX_SERVINGS,
  MAX_SOURCE,
  MAX_STEPS,
  MAX_WHY,
  putInMenu,
  removeCook,
  restoreVersion,
  saveRecipe,
  setCooked,
  setMaybe,
  takeOffMenu,
  type RecipeForm,
} from '../../lib/cucinaRecipesSync'
import { db, type CourseId, type CucinaRecipe } from '../../lib/db'
import { inMenu } from '../../lib/cucinaMenu'
import { dayKey } from '../../lib/dates'
import { shareOrCopy } from '../../lib/share'
import { sameText } from '../../lib/fuzzy'
import { addMeal, deleteMeal } from '../../lib/mealDiarySync'
import { useToday } from '../../lib/useToday'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { useWakeLock } from '../../lib/useWakeLock'
import { portionNumbers } from '../meal-diary/mealPast'
import { defaultMeal, mealMeta } from '../meal-diary/model'
import { mayDiscard } from './discard'
import { monthRanges } from './foods'
import { CHIP, CHIP_OFF, CHIP_ON } from './glossarioKit'
import { backTo, useBack } from '../../lib/listState'
import { atHome } from './pantry'
import { recipeText, scaleLine, stepsHaveWeights } from './portions'
import { DIETS, foodsInLine, recipeDiet, recipeMacros, recipeMonths } from './recipeFoods'
import {
  averageVote,
  courseOf,
  COURSES,
  dishVariants,
  lines,
  menuPlaces,
  recipesInMeal,
  splitNote,
  variantFor,
  type Variant,
} from './recipes'
import { missingFor, nameToBuy } from './withFoods'

// One recipe: /cucina/ricettario/:id (CU14). Each ingredient links to its glossary entry.

const LIST = '/cucina/ricettario'
const day = (ms: number) => new Date(ms).toLocaleDateString('it-IT')

function MenuCard({ recipe, taken }: { recipe: CucinaRecipe; taken: CucinaRecipe | null }) {
  const course = courseOf(recipe.course)
  const here = inMenu(recipe)

  async function enter() {
    if (
      taken &&
      !(await confirm({
        title: `Un solo piatto per ${course.label}`,
        body: `${recipe.name} prende il posto di ${taken.name}, che resta nel ricettario con le sue date.`,
        confirmLabel: 'Sostituisci',
      }))
    )
      return
    await putInMenu(recipe.id)
  }

  return (
    <Card className="mb-3 space-y-2" data-testid="recipe-menu">
      <div className="flex min-h-10 items-center justify-between gap-3 text-sm">
        <span>L’ho fatto io</span>
        <Switch checked={recipe.cooked} onChange={(on) => void setCooked(recipe.id, on)} aria-label="L’ho fatto io" />
      </div>
      {!here && !taken && (
        <div className="flex min-h-10 items-center justify-between gap-3 text-sm">
          <span>Forse nel Menu</span>
          <Switch checked={recipe.maybe} onChange={(on) => void setMaybe(recipe.id, on)} aria-label="Forse nel Menu" />
        </div>
      )}
      {here ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">⭐ Nel Menu dal {day(recipe.menuFrom!)}</p>
          <Button variant="ghost" onClick={() => void takeOffMenu(recipe.id)}>
            Togli dal Menu
          </Button>
        </div>
      ) : (
        <>
          <Button disabled={!recipe.cooked} onClick={() => void enter()}>
            Metti nel Menu
          </Button>
          {!recipe.cooked && <p className={MUTED}>Nel Menu entrano solo i piatti che hai fatto tu.</p>}
          {recipe.menuFrom !== null && recipe.menuTo !== null && (
            <p className={MUTED}>
              È stato nel Menu dal {day(recipe.menuFrom)} al {day(recipe.menuTo)}.
            </p>
          )}
        </>
      )}
    </Card>
  )
}

const VOTES = [1, 2, 3, 4, 5] as const
const showDay = (key: string) => key.split('-').reverse().join('/')

/** Every time it was made: a tap on the vote records it. */
function CooksCard({ recipe }: { recipe: CucinaRecipe }) {
  const [on, setOn] = useState(() => dayKey(new Date()))
  const average = averageVote(recipe)
  return (
    <Card className="mb-3" data-testid="recipe-cooks">
      <h2 className="mb-2 text-sm font-semibold">
        Quando l’ho fatto
        {average !== null && ` · media ${average.toLocaleString('it-IT')} su 5`}
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          value={on}
          onChange={(e) => setOn(e.target.value)}
          aria-label="Giorno"
          className={`!w-auto ${DATE}`}
        />
        <div className="flex" role="group" aria-label="Voto di questa volta">
          {VOTES.map((v) => (
            <button
              key={v}
              type="button"
              disabled={!on}
              aria-label={`Fatto, voto ${v} su 5`}
              onClick={() => void addCook(recipe.id, on, v)}
              className={`size-10 rounded-lg text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 ${FOCUS_RING}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <p className={MUTED}>Tocca un voto per segnare che l’hai fatto.</p>
      <ul className="mt-1">
        {[...recipe.cooks]
          .sort((a, b) => b.day.localeCompare(a.day))
          .map((c) => (
            <li key={c.id} className="flex items-center justify-between text-sm" data-testid="cook">
              <span>
                {showDay(c.day)} · voto {c.vote}
              </span>
              <button
                type="button"
                aria-label={`Togli ${showDay(c.day)}, voto ${c.vote}`}
                onClick={() => void removeCook(recipe.id, c.id)}
                className={`size-10 rounded-lg ${MUTED} ${FOCUS_RING}`}
              >
                ✕
              </button>
            </li>
          ))}
      </ul>
    </Card>
  )
}

/** One portion into the Meal Diary, at the meal of this hour. Only the diary changes, never the pantry (owner). */
function EatenToday({ recipe }: { recipe: CucinaRecipe }) {
  const today = useToday()
  const text = `1 porzione di ${recipe.name}`
  const written = useLiveQuery(
    async () => (await db.meals.where('day').equals(today).toArray()).some((e) => sameText(e.text, text)),
    [today, text],
  )
  const { pending, trigger, confirmUndo } = useUndoSnackbar()

  async function eat() {
    const meal = defaultMeal(new Date().getHours())
    const id = crypto.randomUUID()
    const numbers = portionNumbers(recipe)
    if (await addMeal(today, meal, text, { id, ...(numbers ? { nutrition: numbers } : {}) }))
      trigger(`Nel diario di oggi: ${mealMeta(meal).label.toLowerCase()}`, () => deleteMeal(id))
  }
  return (
    <div className="mt-2">
      <Button variant="ghost" disabled={written !== false} onClick={() => void eat()}>
        {written ? '✓ Nel diario di oggi' : '🍽️ Mangiata oggi'}
      </Button>
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}

function MacrosCard({ recipe }: { recipe: CucinaRecipe }) {
  const m = recipeMacros(recipe)
  return (
    <Card className="mb-3" data-testid="recipe-macros">
      <h2 className="mb-2 text-sm font-semibold">Macro a porzione</h2>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span>
          <b className="text-lg">{m?.kcal ?? '–'}</b> kcal
        </span>
        <span className="self-end">Proteine {m?.proteinG ?? '–'} g</span>
        <span className="self-end">Carboidrati {m?.carbsG ?? '–'} g</span>
        <span className="self-end">Grassi {m?.fatG ?? '–'} g</span>
      </p>
      <p className={`mt-1 ${MUTED}`}>
        {m === null
          ? 'Scrivi gli ingredienti con le quantità e si calcolano da sole.'
          : m.source === 'mano'
            ? 'Scritte a mano.'
            : 'Stima dagli ingredienti.'}
        {m !== null && m.missing.length > 0 && ` Non contati: ${m.missing.join(' · ')}.`}
      </p>
      <EatenToday recipe={recipe} />
    </Card>
  )
}

function FoodLinks({ line, from }: { line: string; from: string }) {
  return foodsInLine(line).map((f) => (
    <Link
      key={f.id}
      to={`/cucina/glossario/${f.id}`}
      state={backTo(from)}
      className={`inline-flex min-h-10 items-center rounded-lg px-1 text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`}
    >
      {f.emoji} {f.name}
    </Link>
  ))
}

function RecipeLink({ recipe, from }: { recipe: CucinaRecipe; from: string }) {
  return (
    <Link
      to={`${LIST}/${recipe.id}`}
      state={backTo(from)}
      className={`inline-flex min-h-10 items-center rounded-lg px-1 font-semibold text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`}
    >
      {courseOf(recipe.course).emoji} {recipe.name}
    </Link>
  )
}

function VariantsCard({
  recipe,
  variants,
  dishes,
  month,
}: {
  recipe: CucinaRecipe
  variants: Variant[]
  dishes: CucinaRecipe[]
  month: number
}) {
  return (
    <Card className="mb-3" data-testid="recipe-variants">
      <h2 className="mb-2 text-sm font-semibold">Varianti di stagione</h2>
      <ul className="space-y-1 text-sm">
        {variants.map((v, i) => {
          const now = (v.season.months as readonly number[]).includes(month)
          const dish = variantFor(v.text, recipe, dishes)
          return (
            <li key={i} className={`flex flex-wrap items-center gap-x-2 ${now ? 'font-semibold' : ''}`}>
              <span>
                {v.season.emoji} {v.season.name}
                {now && ' (adesso)'}: {v.text}
              </span>
              {dish ? <RecipeLink recipe={dish} from={recipe.name} /> : <FoodLinks line={v.text} from={recipe.name} />}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function Ingredients({ recipe, factor }: { recipe: CucinaRecipe; factor: number }) {
  return (
    <ul className="space-y-1">
      {lines(recipe.ingredients).map((line, i) => {
        const { text, scaled } = scaleLine(line, factor)
        return (
          <li key={i} className="flex flex-wrap items-center gap-x-2" data-testid="ingredient">
            <span>
              {text}
              {!scaled && /\d|\bmezz/i.test(line) && <span className={MUTED}> · dose non cambiata</span>}
            </span>
            <span className="text-sm">
              <FoodLinks line={line} from={recipe.name} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** − N porzioni +: only what is shown and shared changes, never the recipe. */
function Portions({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const step = `size-10 rounded-lg border text-lg font-semibold disabled:opacity-40 ${CHIP_OFF} ${FOCUS_RING}`
  return (
    <div className="mb-2 flex items-center gap-3 text-sm" role="group" aria-label="Porzioni">
      <button
        type="button"
        aria-label="Una porzione in meno"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        className={step}
      >
        −
      </button>
      <span role="status" className="min-w-20 text-center font-medium">
        {value} {value === 1 ? 'porzione' : 'porzioni'}
      </span>
      <button
        type="button"
        aria-label="Una porzione in più"
        disabled={value >= MAX_SERVINGS}
        onClick={() => onChange(value + 1)}
        className={step}
      >
        +
      </button>
    </div>
  )
}

/** What the pantry lacks for this dish; a tap puts it in "Da comprare". Nothing while the pantry is unused. */
function MissingCard({ recipe }: { recipe: CucinaRecipe }) {
  const pantry = useLiveQuery(() => db.cucinaPantry.toArray(), [])
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  if (!pantry?.length || !recipe.ingredients.trim()) return null
  const wanted = missingFor(recipe, atHome(pantry)).flatMap((m) =>
    m.foods.length > 0
      ? m.foods.map((f) => ({ id: f.id as string | null, name: f.name, emoji: f.emoji }))
      : [{ id: otherId(nameToBuy(m.name)), name: nameToBuy(m.name), emoji: '📦' }],
  )

  async function buy(name: string, id: string) {
    const before = await addToShopping(name, id)
    trigger(`${name}: in Da comprare`, () => (before ? restorePantryItem(before) : removeFromPantry(id)))
  }
  return (
    <Card className="mb-3" data-testid="recipe-missing">
      <h2 className="mb-2 text-sm font-semibold">{wanted.length === 0 ? '✅ Hai tutto' : 'Ti manca'}</h2>
      {wanted.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2">
            {wanted.map(({ id, name, emoji }) => {
              const listed = pantry.some((p) => p.id === id && p.status === 'out')
              return (
                <button
                  key={id ?? name}
                  type="button"
                  aria-pressed={listed}
                  disabled={listed || id === null}
                  onClick={() => id && void buy(name, id)}
                  className={`${CHIP} text-left ${FOCUS_RING} ${listed ? CHIP_ON : CHIP_OFF}`}
                >
                  {emoji} {name}
                </button>
              )
            })}
          </div>
          <p className={`mt-2 ${MUTED}`}>Tocca per metterlo in Da comprare. ✓ = c’è già.</p>
        </>
      )}
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </Card>
  )
}

function ShareButton({ recipe, servings }: { recipe: CucinaRecipe; servings: number }) {
  const [message, setMessage] = useState('')
  async function share() {
    try {
      setMessage(
        (await shareOrCopy(recipeText(recipe, servings), { title: recipe.name })) === 'copied' ? 'Copiata' : '',
      )
    } catch {
      setMessage('Copia non riuscita')
    }
  }
  return (
    <>
      <Button variant="ghost" onClick={() => void share()}>
        Condividi
      </Button>
      <span role="status" className={MUTED}>
        {message}
      </span>
    </>
  )
}

function CookingCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="mb-3">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      {children}
    </Card>
  )
}

/** What the recipe said before each edit, latest first. */
function VersionsCard({ recipe }: { recipe: CucinaRecipe }) {
  const versions = [...(recipe.versions ?? [])].reverse()
  if (versions.length === 0) return null

  async function restore(versionId: string, when: string) {
    if (
      await confirm({
        title: `Tornare alla versione del ${when}?`,
        body: 'Cambiano ingredienti, preparazione e note. Quella di adesso resta tra le versioni precedenti.',
        confirmLabel: 'Ripristina',
      })
    )
      await restoreVersion(recipe.id, versionId)
  }

  return (
    <Card className="mb-3" data-testid="recipe-versions">
      <h2 className="mb-2 text-sm font-semibold">Versioni precedenti</h2>
      {versions.map((v) => (
        <details key={v.id} className="text-sm" data-testid="recipe-version">
          <summary className={`min-h-10 cursor-pointer rounded-lg py-2 ${FOCUS_RING}`}>
            Fino al {day(v.savedAt)}
            {v.why && ` · ${v.why}`}
          </summary>
          <div className="space-y-2 pb-3">
            {(
              [
                ['Ingredienti', v.ingredients],
                ['Preparazione', v.steps],
                ['Note', v.note],
              ] as const
            )
              .filter(([, text]) => text.trim())
              .map(([label, text]) => (
                <div key={label}>
                  <h3 className="font-medium">{label}</h3>
                  <p className="whitespace-pre-line">{text}</p>
                </div>
              ))}
            <Button variant="ghost" onClick={() => void restore(v.id, day(v.savedAt))}>
              Ripristina
            </Button>
          </div>
        </details>
      ))}
    </Card>
  )
}

function EditForm({
  recipe,
  onSaved,
  onCancel,
  onChanged,
}: {
  recipe: CucinaRecipe
  onSaved: () => void
  onCancel: () => void
  /** At the first touch: leaving asks before losing it. */
  onChanged: () => void
}) {
  const [form, setForm] = useState<RecipeForm>({
    name: recipe.name,
    course: recipe.course,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    note: recipe.note,
    source: recipe.source,
    difficulty: recipe.difficulty,
    servings: recipe.servings,
    kcal: recipe.kcal,
    proteinG: recipe.proteinG,
    carbsG: recipe.carbsG,
    fatG: recipe.fatG,
  })
  const [why, setWhy] = useState('')
  const area = (key: 'ingredients' | 'steps' | 'note', label: string, max: number, rows: number, hint: string) => (
    <label className="block text-sm font-medium">
      {label}
      <textarea
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        maxLength={max}
        rows={rows}
        placeholder={hint}
        className={`mt-1 font-normal ${TEXTAREA}`}
      />
    </label>
  )
  const number = (key: 'kcal' | 'proteinG' | 'carbsG' | 'fatG', label: string) => (
    <label className="block text-sm font-medium">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={form[key] ?? ''}
        onChange={(e) => setForm({ ...form, [key]: e.target.value === '' ? null : Number(e.target.value) })}
        placeholder="auto"
        className={`mt-1 font-normal ${INPUT}`}
      />
    </label>
  )
  return (
    <form
      className="space-y-3"
      onChange={onChanged}
      onSubmit={(e) => {
        e.preventDefault()
        void saveRecipe(recipe.id, form, why).then(onSaved)
      }}
    >
      <label className="block text-sm font-medium">
        Nome
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          maxLength={MAX_RECIPE_NAME}
          className={`mt-1 font-normal ${INPUT}`}
        />
      </label>
      <label className="block text-sm font-medium">
        Portata
        <select
          value={form.course}
          onChange={(e) => setForm({ ...form, course: e.target.value as CourseId })}
          className={`mt-1 font-normal ${SELECT}`}
        >
          {COURSES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">
          Difficoltà
          <select
            value={form.difficulty ?? ''}
            onChange={(e) => setForm({ ...form, difficulty: e.target.value === '' ? null : Number(e.target.value) })}
            className={`mt-1 font-normal ${SELECT}`}
          >
            <option value="">Non so</option>
            {VOTES.map((v) => (
              <option key={v} value={v}>
                {v} su 5
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Porzioni
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_SERVINGS}
            required
            value={form.servings || ''}
            onChange={(e) => setForm({ ...form, servings: Number(e.target.value) })}
            className={`mt-1 font-normal ${INPUT}`}
          />
        </label>
      </div>
      {area('ingredients', 'Ingredienti', MAX_INGREDIENTS, 8, 'Uno per riga: 250 g di mascarpone')}
      {area('steps', 'Preparazione', MAX_STEPS, 8, 'Un passo per riga')}
      <fieldset>
        <legend className={MUTED}>Macro a porzione: vuote si calcolano dagli ingredienti</legend>
        <div className="mt-1 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {number('kcal', 'kcal')}
          {number('proteinG', 'Proteine (g)')}
          {number('carbsG', 'Carboidrati (g)')}
          {number('fatG', 'Grassi (g)')}
        </div>
      </fieldset>
      <label className="block text-sm font-medium">
        Da dove viene
        <input
          value={form.source}
          onChange={(e) => setForm({ ...form, source: e.target.value })}
          maxLength={MAX_SOURCE}
          placeholder="Un libro, un sito, famiglia…"
          className={`mt-1 font-normal ${INPUT}`}
        />
      </label>
      {area(
        'note',
        'Note',
        MAX_RECIPE_NOTE,
        3,
        'A chi lo cucini, cosa cambiare… Una riga «Estate: pesche» diventa una variante di stagione, «Cucina: giapponese» il tipo di cucina',
      )}
      <label className="block text-sm font-medium">
        Perché la cambi (facoltativo)
        <input
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          maxLength={MAX_WHY}
          placeholder="Troppo salata, fuoco più basso…"
          className={`mt-1 font-normal ${INPUT}`}
        />
        <span className={`font-normal ${MUTED}`}>La versione di adesso resta tra le precedenti.</span>
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={!form.name.trim()}>
          Salva
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Annulla
        </Button>
      </div>
    </form>
  )
}

/** A new recipe is a new page: portions and an open form never pass from one to the other. */
export function Ricetta() {
  const { id = '' } = useParams()
  return <RecipePage key={id} id={id} />
}

function RecipePage({ id }: { id: string }) {
  const navigate = useNavigate()
  const guest = useGuestViewer()
  const [editing, setEditing] = useState(false)
  const [changed, setChanged] = useState(false)
  /** Portions shown; null = the recipe's own. */
  const [shown, setShown] = useState<number | null>(null)
  const back = useBack({ to: LIST, label: 'Ricette' })
  const [month] = useState(() => new Date().getMonth() + 1)
  const all = useLiveQuery(() => db.cucinaRecipes.toArray(), [])
  const meals = useLiveQuery(() => db.meals.toArray(), [])
  const recipe = guest ? undefined : all?.find((r) => r.id === id)
  useWakeLock(!editing && Boolean(recipe?.steps.trim()))
  if (!all) return null

  if (!recipe) {
    return (
      <div>
        <BackLink to={LIST}>Ricette</BackLink>
        <p className="text-sm">Ricetta non trovata.</p>
      </div>
    )
  }

  const course = courseOf(recipe.course)
  const months = recipeMonths(recipe)
  const diet = recipeDiet(recipe)
  const dietTag = DIETS.find((d) => d.id === diet?.id)
  const { text: note, variants, cuisine } = splitNote(recipe.note)
  const dishes = dishVariants(recipe, all)
  const taken = menuPlaces(all).find((p) => p.course.id === recipe.course)?.dish ?? null
  const eaten = (meals ?? []).filter((m) => recipesInMeal(m.text, all).some((r) => r.id === recipe.id)).length

  const servings = shown ?? recipe.servings
  const factor = servings / recipe.servings

  function closeForm() {
    setEditing(false)
    setChanged(false)
  }
  async function leave() {
    if (!(await mayDiscard(changed))) return
    if (back.onClick) back.onClick()
    else await navigate(back.to)
  }

  async function remove(r: CucinaRecipe) {
    if (!(await confirm({ title: `Eliminare ${r.name}?`, confirmLabel: 'Elimina', danger: true }))) return
    await deleteRecipe(r.id)
    await navigate(LIST)
  }

  return (
    <div>
      <PageHeader
        emoji={course.emoji}
        title={recipe.name}
        subtitle={[
          course.label,
          recipe.difficulty && `difficoltà ${recipe.difficulty} su 5`,
          `${recipe.servings} ${recipe.servings === 1 ? 'porzione' : 'porzioni'}`,
        ]
          .filter(Boolean)
          .join(' · ')}
        back={editing ? { ...back, onClick: () => void leave() } : back}
      />
      {editing ? (
        <EditForm
          recipe={recipe}
          onSaved={closeForm}
          onCancel={() => void mayDiscard(changed).then((ok) => ok && closeForm())}
          onChanged={() => setChanged(true)}
        />
      ) : (
        <>
          {/* Cooking first, larger, with the screen kept on (RV15); the record-keeping comes after. */}
          <div className="md:grid md:grid-cols-[2fr_3fr] md:items-start md:gap-3">
            <CookingCard title="Ingredienti">
              {recipe.ingredients.trim() ? (
                <>
                  <Portions value={servings} onChange={setShown} />
                  <Ingredients recipe={recipe} factor={factor} />
                </>
              ) : (
                <p className={MUTED}>Ancora da scrivere.</p>
              )}
            </CookingCard>
            <CookingCard title="Preparazione">
              {recipe.steps.trim() ? (
                <>
                  {factor !== 1 && stepsHaveWeights(recipe.steps) && (
                    <p className={`mb-2 ${MUTED}`}>Qui le dosi restano per {recipe.servings}.</p>
                  )}
                  <ol className="list-decimal space-y-2 pl-6">
                    {lines(recipe.steps).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className={MUTED}>Ancora da scrivere.</p>
              )}
            </CookingCard>
          </div>
          <MissingCard recipe={recipe} />
          {cuisine && (
            <p className="mb-1 text-sm" data-testid="recipe-cuisine">
              🌍 Cucina: {cuisine}
            </p>
          )}
          {diet && dietTag && (
            <p className="mb-1 text-sm" data-testid="recipe-diet">
              {dietTag.emoji} {dietTag.label}
              {diet.check.length > 0 && <span className={MUTED}> · da controllare: {diet.check.join(', ')}</span>}
            </p>
          )}
          <p className="mb-3 text-sm" data-testid="recipe-season">
            🌱 Di stagione: {months === null && 'tutto l’anno'}
            {months?.length === 0 && 'gli ingredienti freschi hanno mesi diversi, scegli una variante'}
            {months && months.length > 0 && monthRanges(months)}
            {months?.includes(month) && ', anche adesso'}
          </p>
          <MenuCard recipe={recipe} taken={taken?.id === recipe.id ? null : taken} />
          {dishes.length > 0 && (
            <Card className="mb-3" data-testid="recipe-dishes">
              <h2 className="mb-2 text-sm font-semibold">Altre versioni</h2>
              <ul className="text-sm">
                {dishes.map((d) => (
                  <li key={d.id}>
                    <RecipeLink recipe={d} from={recipe.name} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {variants.length > 0 && <VariantsCard recipe={recipe} variants={variants} dishes={dishes} month={month} />}
          <MacrosCard recipe={recipe} />
          <CooksCard recipe={recipe} />
          {recipe.source && (
            <p className="mb-3 text-sm" data-testid="recipe-source">
              <span className="font-medium">Da dove viene:</span> {recipe.source}
            </p>
          )}
          {note && (
            <Card className="mb-3">
              <h2 className="mb-2 text-sm font-semibold">Note</h2>
              <p className="text-sm whitespace-pre-line">{note}</p>
            </Card>
          )}
          {eaten > 0 && (
            <p className={`mb-3 ${MUTED}`}>
              Nel diario pasti: {eaten} {eaten === 1 ? 'volta' : 'volte'}.
            </p>
          )}
          <VersionsCard recipe={recipe} />
          <div className="flex items-center gap-2">
            <Button onClick={() => setEditing(true)}>Modifica</Button>
            <ShareButton recipe={recipe} servings={servings} />
            <Button variant="danger" className="ml-auto" onClick={() => void remove(recipe)}>
              Elimina
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

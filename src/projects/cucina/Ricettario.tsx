import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { INPUT, SELECT } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { EmptyState } from '../../components/EmptyState'
import { SectionTitle } from '../../components/SectionTitle'
import { MUTED } from '../../components/text'
import { addRecipe, MAX_RECIPE_NAME } from '../../lib/cucinaRecipesSync'
import { db, type CourseId, type CucinaRecipe } from '../../lib/db'
import { inMenu } from '../../lib/cucinaMenu'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { CucinaHeader } from './CucinaHeader'
import { CHIP, CHIP_OFF, CHIP_ON } from './glossarioKit'
import { recipeMonths } from './recipeFoods'
import { averageVote, COURSES, menuPlaces, type MenuPlace } from './recipes'

// /cucina/ricettario (CU14): "Il Menu", eight places with one dish each, then every recipe by course.
// The owner's data: signed out it is this device's, a signed-in guest sees none of it.

const ROW = `flex min-h-12 items-center gap-3 px-4 py-2 text-sm ${FOCUS_RING}`

function Place({ place }: { place: MenuPlace }) {
  const { course, dish, maybe } = place
  return (
    <li data-testid={`menu-${course.id}`} className="flex min-h-12 items-center gap-3 px-4 py-1">
      <span aria-hidden="true" className={`text-xl ${dish ? '' : 'opacity-40 grayscale'}`}>
        {course.emoji}
      </span>
      <span className={`w-28 shrink-0 ${MUTED}`}>{course.label}</span>
      <span className="min-w-0 flex-1 text-sm">
        {dish ? (
          <Link
            to={`/cucina/ricettario/${dish.id}`}
            className={`flex min-h-10 items-center rounded font-semibold ${FOCUS_RING}`}
          >
            {dish.name}
          </Link>
        ) : maybe.length > 0 ? (
          maybe.map((r) => (
            <Link
              key={r.id}
              to={`/cucina/ricettario/${r.id}`}
              className={`flex min-h-10 items-center rounded italic ${FOCUS_RING}`}
            >
              forse: {r.name}
            </Link>
          ))
        ) : (
          <span className={MUTED}>vuoto</span>
        )}
      </span>
    </li>
  )
}

function RecipeRow({ recipe, inSeason }: { recipe: CucinaRecipe; inSeason: boolean }) {
  const vote = averageVote(recipe)
  return (
    <li>
      <Link to={`/cucina/ricettario/${recipe.id}`} className={ROW} data-testid="recipe">
        <span className="min-w-0 flex-1 font-medium break-words">
          {recipe.name}
          {inSeason && (
            <span title="Di stagione adesso" aria-label="di stagione adesso">
              {' 🌱'}
            </span>
          )}
        </span>
        <span className={`shrink-0 ${MUTED}`}>
          {vote !== null && `voto ${vote.toLocaleString('it-IT')} · `}
          {inMenu(recipe) ? '⭐ nel Menu' : recipe.cooked ? 'fatto da me' : 'da provare'}
        </span>
      </Link>
    </li>
  )
}

function AddForm() {
  const [name, setName] = useState('')
  const [course, setCourse] = useState<CourseId>('antipasto')
  const navigate = useNavigate()
  return (
    <form
      className="mb-4 flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        void addRecipe(name, course).then((id) => id && navigate(`/cucina/ricettario/${id}`))
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={MAX_RECIPE_NAME}
        placeholder="Nuovo piatto…"
        aria-label="Nuovo piatto"
        className={`${INPUT} sm:w-auto sm:flex-1`}
      />
      <select
        value={course}
        onChange={(e) => setCourse(e.target.value as CourseId)}
        aria-label="Portata"
        className={`${SELECT} !w-auto flex-1`}
      >
        {COURSES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <Button type="submit" disabled={!name.trim()}>
        Aggiungi
      </Button>
    </form>
  )
}

export function Ricettario() {
  const guest = useGuestViewer()
  const recipes = useLiveQuery(() => db.cucinaRecipes.toArray(), [])
  const [onlySeason, setOnlySeason] = useState(false)
  const [month] = useState(() => new Date().getMonth() + 1)
  const seasonal = useMemo(
    () => new Set((recipes ?? []).filter((r) => recipeMonths(r)?.includes(month)).map((r) => r.id)),
    [recipes, month],
  )

  if (guest) {
    return (
      <div>
        <CucinaHeader />
        <EmptyState
          emoji="📖"
          title="Il ricettario è personale"
          hint="Stagione, Glossario e Tecniche sono aperti a tutti."
        />
      </div>
    )
  }

  const places = menuPlaces(recipes ?? [])
  const filled = places.filter((p) => p.dish).length
  return (
    <div>
      <CucinaHeader />
      {recipes && (
        <>
          <SectionTitle>Il Menu · {filled} su 8</SectionTitle>
          <Card className="mb-6 !p-0">
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {places.map((p) => (
                <Place key={p.course.id} place={p} />
              ))}
            </ul>
          </Card>
          <SectionTitle>Ricette</SectionTitle>
          <AddForm />
          {(seasonal.size > 0 || onlySeason) && (
            <button
              type="button"
              aria-pressed={onlySeason}
              onClick={() => setOnlySeason(!onlySeason)}
              className={`mb-4 ${CHIP} ${FOCUS_RING} ${onlySeason ? CHIP_ON : CHIP_OFF}`}
            >
              🌱 Di stagione adesso ({seasonal.size})
            </button>
          )}
          {COURSES.map((course) => {
            const mine = recipes
              .filter((r) => r.course === course.id && (!onlySeason || seasonal.has(r.id)))
              .sort((a, b) => Number(inMenu(b)) - Number(inMenu(a)) || a.name.localeCompare(b.name, 'it'))
            if (mine.length === 0) return null
            return (
              <section key={course.id} className="mb-4">
                <SectionTitle as="h3">
                  {course.emoji} {course.label}
                </SectionTitle>
                <Card className="!p-0">
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {mine.map((r) => (
                      <RecipeRow key={r.id} recipe={r} inSeason={seasonal.has(r.id)} />
                    ))}
                  </ul>
                </Card>
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}

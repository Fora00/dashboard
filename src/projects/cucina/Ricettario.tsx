import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { INPUT, SELECT } from '../../components/field'
import { Fold, FOLD_CARD } from '../../components/Fold'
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
import { backTo, useListParams, useSearchText } from '../../lib/listState'
import { normalize } from './normalize'
import { DIETS, recipeDiet, recipeMonths, suitsDiet, type DietId } from './recipeFoods'
import { averageVote, COURSES, menuPlaces, splitNote, type MenuPlace } from './recipes'

// Ricette, /cucina/ricettario (CU14): "Il Menu" (eight places with one dish each) in a closed row, then every recipe
// by course, with one search and the filters behind Filtri (UR1).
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
            state={backTo('Ricette')}
            className={`flex min-h-10 items-center rounded font-semibold ${FOCUS_RING}`}
          >
            {dish.name}
          </Link>
        ) : maybe.length > 0 ? (
          maybe.map((r) => (
            <Link
              key={r.id}
              to={`/cucina/ricettario/${r.id}`}
              state={backTo('Ricette')}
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
  const diet = DIETS.find((d) => d.id === recipeDiet(recipe)?.id)
  return (
    <li>
      <Link to={`/cucina/ricettario/${recipe.id}`} state={backTo('Ricette')} className={ROW} data-testid="recipe">
        <span className="min-w-0 flex-1 font-medium break-words">
          {recipe.name}
          {inSeason && (
            <span title="Di stagione adesso" aria-label="di stagione adesso">
              {' 🌱'}
            </span>
          )}
          {diet && (
            <span title={diet.label} aria-label={diet.label.toLowerCase()}>
              {` ${diet.emoji}`}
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
        autoFocus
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
  const [params, setParams] = useListParams()
  const [query, setQuery] = useSearchText(params.get('q') ?? '')
  const [adding, setAdding] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const onlySeason = params.get('stagione') === 'si'
  const diet: DietId | null = DIETS.find((d) => d.id === params.get('dieta'))?.id ?? null
  const cuisine = params.get('tipo') ?? ''
  const cuisines = useMemo(
    () =>
      [...new Set((recipes ?? []).flatMap((r) => splitNote(r.note).cuisine ?? []))].sort((a, b) =>
        a.localeCompare(b, 'it'),
      ),
    [recipes],
  )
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
          title="Le ricette sono personali"
          hint="Alimenti, Cosa ci faccio e Tecniche sono aperti a tutti."
        />
      </div>
    )
  }

  const places = menuPlaces(recipes ?? [])
  const filled = places.filter((p) => p.dish).length
  const filterCount = (diet ? 1 : 0) + (cuisine ? 1 : 0) + (onlySeason ? 1 : 0)
  const q = normalize(query)
  const shown = (recipes ?? []).filter(
    (r) =>
      (!q || normalize(`${r.name} | ${r.ingredients.replaceAll('\n', ' | ')}`).includes(q)) &&
      (!onlySeason || seasonal.has(r.id)) &&
      (!cuisine || splitNote(r.note).cuisine === cuisine) &&
      (!diet || suitsDiet(recipeDiet(r), diet)),
  )
  return (
    <div>
      <CucinaHeader>
        <Button aria-expanded={adding} onClick={() => setAdding(!adding)}>
          + Nuova
        </Button>
      </CucinaHeader>
      {adding && <AddForm />}
      {recipes && (
        <>
          {recipes.length > 0 && (
            <div className="flex gap-2">
              <input
                type="search"
                aria-label="Cerca una ricetta o un ingrediente"
                placeholder="Cerca una ricetta…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setParams({ q: e.target.value })
                }}
                className={`${INPUT} min-w-0 flex-1`}
              />
              <button
                type="button"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen(!filtersOpen)}
                className={`${CHIP} shrink-0 ${FOCUS_RING} ${filterCount > 0 ? CHIP_ON : CHIP_OFF}`}
              >
                Filtri{filterCount > 0 ? ` · ${filterCount}` : ''}
              </button>
            </div>
          )}
          {filtersOpen && (
            <div className="mt-2 space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Dieta">
                {DIETS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={diet === d.id}
                    onClick={() => setParams({ dieta: diet === d.id ? null : d.id })}
                    className={`${CHIP} ${FOCUS_RING} ${diet === d.id ? CHIP_ON : CHIP_OFF}`}
                  >
                    {d.emoji} {d.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-pressed={onlySeason}
                onClick={() => setParams({ stagione: onlySeason ? null : 'si' })}
                className={`${CHIP} ${FOCUS_RING} ${onlySeason ? CHIP_ON : CHIP_OFF}`}
              >
                🌱 Di stagione adesso ({seasonal.size})
              </button>
              {(cuisines.length > 1 || cuisine) && (
                <select
                  aria-label="Tipo di cucina"
                  value={cuisine}
                  onChange={(e) => setParams({ tipo: e.target.value })}
                  className={SELECT}
                >
                  <option value="">🌍 Tutte le cucine</option>
                  {[...new Set([...cuisines, ...(cuisine ? [cuisine] : [])])].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              )}
            </div>
          )}
          <div className={`mt-3 mb-5 ${FOLD_CARD}`}>
            <Fold title="⭐ Il Menu" summary={`${filled} su 8`}>
              <ul className="-mx-4 divide-y divide-slate-100 dark:divide-slate-800">
                {places.map((p) => (
                  <Place key={p.course.id} place={p} />
                ))}
              </ul>
            </Fold>
          </div>
          {recipes.length === 0 && (
            <EmptyState emoji="📖" title="Nessuna ricetta" hint="Aggiungi il primo piatto con + Nuova." />
          )}
          {recipes.length > 0 && shown.length === 0 && <p className="text-sm">Nessuna ricetta trovata.</p>}
          {COURSES.map((course) => {
            const mine = shown
              .filter((r) => r.course === course.id)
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

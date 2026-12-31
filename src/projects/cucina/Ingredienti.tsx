import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { INPUT } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { SectionTitle } from '../../components/SectionTitle'
import { MUTED } from '../../components/text'
import { db } from '../../lib/db'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { CucinaHeader, DispensaTabs } from './CucinaHeader'
import { foodById, type Food } from './foods'
import { CHIP, CHIP_OFF, CHIP_ON } from './glossarioKit'
import { backTo } from '../../lib/listState'
import { atHome } from './pantry'
import { dishIdeas, goesWithAll, matchRecipes, suggestFoods } from './withFoods'

// "Cosa ci faccio" (CU15), the other half of the Dispensa: /cucina/ingredienti?con=uova,spinaci.
// The picked foods live in the URL only; what is in the Dispensa (CU16) is never missing. The glossary part is public; the owner's
// recipes are hidden from a signed-in guest, as on Ricette.

const MAX_IDEAS = 12

const names = (foods: readonly Food[]) => foods.map((f) => f.name).join(', ')

export function Ingredienti() {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [allIdeas, setAllIdeas] = useState(false)
  const guest = useGuestViewer()
  const recipes = useLiveQuery(() => db.cucinaRecipes.toArray(), [])

  const pantry = useLiveQuery(() => db.cucinaPantry.toArray(), [])
  const home = useMemo(() => atHome(guest ? [] : (pantry ?? [])), [guest, pantry])

  const con = params.get('con') ?? ''
  const picked = useMemo(
    () => [...new Set(con.split(','))].map((id) => foodById(id)).filter((f) => f !== undefined),
    [con],
  )
  const suggestions = useMemo(() => suggestFoods(query, picked), [query, picked])
  const matches = useMemo(() => matchRecipes(picked, recipes ?? [], home), [picked, recipes, home])
  const partners = useMemo(() => goesWithAll(picked), [picked])
  const ideas = useMemo(() => dishIdeas(picked), [picked])

  // Nothing to type for what is at home: one tap picks it.
  const fromPantry = home.foods.filter((f) => !picked.includes(f))

  function show(foods: readonly Food[]) {
    setAllIdeas(false)
    setParams(foods.length > 0 ? { con: foods.map((f) => f.id).join(',') } : {}, { replace: true })
  }
  function add(food: Food) {
    show([...picked, food])
    setQuery('')
  }

  return (
    <div>
      <CucinaHeader />
      {!guest && <DispensaTabs />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (suggestions[0]) add(suggestions[0])
        }}
      >
        <input
          type="search"
          aria-label="Aggiungi un ingrediente"
          placeholder="Con quali ingredienti?"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={INPUT}
        />
      </form>
      {query.trim() && (
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Alimenti trovati">
          {suggestions.map((f) => (
            <button key={f.id} type="button" onClick={() => add(f)} className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}>
              {f.emoji} {f.name}
            </button>
          ))}
          {suggestions.length === 0 && <p className="text-sm">Nessun alimento trovato.</p>}
        </div>
      )}
      {picked.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Ingredienti scelti">
          {picked.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-label={`Togli ${f.name}`}
              onClick={() => show(picked.filter((p) => p !== f))}
              className={`${CHIP} before:content-none ${FOCUS_RING} ${CHIP_ON}`}
            >
              {f.emoji} {f.name} ✕
            </button>
          ))}
        </div>
      )}

      {!query.trim() && fromPantry.length > 0 && (
        <div className="-mx-4 mt-3 overflow-x-auto px-4 pb-1">
          <div className="flex w-max gap-2" role="group" aria-label="Dalla dispensa">
            {fromPantry.map((f) => (
              <button key={f.id} type="button" onClick={() => add(f)} className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}>
                {f.emoji} {f.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {picked.length === 0 && (
        <p className={`mt-3 ${MUTED}`}>Scegli due o tre alimenti: vedi cosa puoi farci e cosa ci sta bene.</p>
      )}
      <div className="mt-6 space-y-6">
        {!guest && recipes && (picked.length > 0 || matches.length > 0) && (
          <section data-testid="with-recipes">
            <SectionTitle>{picked.length > 0 ? 'Le mie ricette' : 'Con quello che ho in dispensa'}</SectionTitle>
            {matches.length === 0 ? (
              <p className="text-sm">Nessuna tua ricetta con questi ingredienti.</p>
            ) : (
              <>
                <Card className="!p-0">
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(picked.length > 0 ? matches : matches.slice(0, MAX_IDEAS)).map(({ recipe, used, missing }) => (
                      <li key={recipe.id}>
                        <Link
                          to={`/cucina/ricettario/${recipe.id}`}
                          state={backTo('Cosa ci faccio')}
                          data-testid="with-recipe"
                          className={`flex min-h-12 flex-col justify-center px-4 py-2 text-sm ${FOCUS_RING}`}
                        >
                          <span className="font-medium break-words">{recipe.name}</span>
                          <span className={MUTED}>
                            {picked.length > 1 && `Usa ${names(used)} · `}
                            {missing.length === 0 ? '✅ hai tutto' : `manca: ${missing.join(', ')}`}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
                <p className={`mt-1 ${MUTED}`}>
                  Acqua, sale, pepe e olio si danno per presenti
                  {home.foods.length + home.others.length > 0 && '; quello che è in dispensa conta'}.
                </p>
              </>
            )}
          </section>
        )}

        {picked.length > 0 && (
          <>
            <section data-testid="with-ideas">
              <SectionTitle>Idee di piatti</SectionTitle>
              {ideas.length === 0 ? (
                <p className="text-sm">Nessun piatto del glossario li mette insieme.</p>
              ) : (
                <>
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {(allIdeas ? ideas : ideas.slice(0, MAX_IDEAS)).map((d) => (
                      <li key={d.name}>
                        {d.name}
                        {picked.length > 2 && <span className={MUTED}> · {names(d.used)}</span>}
                      </li>
                    ))}
                  </ul>
                  {!allIdeas && ideas.length > MAX_IDEAS && (
                    <button
                      type="button"
                      onClick={() => setAllIdeas(true)}
                      className={`mt-2 ${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}
                    >
                      Mostra tutte ({ideas.length})
                    </button>
                  )}
                </>
              )}
            </section>

            <section data-testid="with-partners">
              <SectionTitle>{picked.length > 1 ? 'Sta bene con tutti' : 'Ci sta bene'}</SectionTitle>
              {partners.length === 0 ? (
                <p className="text-sm">Niente che stia bene con tutti: prova a togliere un ingrediente.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {partners.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-label={`Aggiungi ${f.name}`}
                      onClick={() => add(f)}
                      className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}
                    >
                      {f.emoji} {f.name}
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}

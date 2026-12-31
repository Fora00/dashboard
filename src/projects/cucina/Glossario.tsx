import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FOCUS_RING } from '../../components/focus'
import { MoreMenu } from '../../components/MoreMenu'
import { MUTED } from '../../components/text'
import { favouriteIds, filterFavourites } from '../../lib/cucinaNotesSync'
import { db } from '../../lib/db'
import { useGuestViewer } from '../../lib/useGuestViewer'
import {
  ALLERGEN_LABELS,
  ALLERGENS,
  CATEGORIES,
  CATEGORY_LABELS,
  FOODS,
  foodById,
  inSeasonNow,
  searchFoods,
  type Allergen,
  type FoodCategory,
} from './foods'
import { CucinaHeader } from './CucinaHeader'
import { CHIP, CHIP_OFF, CHIP_ON, MAX_COMPARE } from './glossarioKit'
import { backTo, useListParams, useSearchText } from '../../lib/listState'
import { DiStagione } from './Stagione'

// Alimenti (CU3; season and glossary are one section since UR1): what is in season first, then every food. List at /cucina/glossario, entry at /cucina/glossario/:id.
// Static typed data (foods.ts), fully offline, public.
// CU7: the owner's star and one note per food (Dexie cucinaFoodNotes, synced owner-only by
// cucinaNotesSync.ts). Shown signed out too (local-first: on the owner's devices before signing in,
// and on a friend's own device it is that device's data only, never synced); hidden from a signed-in
// guest (useGuestViewer), whose pushes the owner-only table would reject anyway.

/** The starred food ids, live from Dexie (empty while loading). */
function useFavourites(): Set<string> {
  const notes = useLiveQuery(() => db.cucinaFoodNotes.toArray(), [])
  return useMemo(() => favouriteIds(notes ?? []), [notes])
}

export function Glossario() {
  const [now] = useState(() => new Date().getMonth() + 1)
  // Compare mode (CU8): `?confronta=<id>` opens it with that food already picked. State only, no Dexie.
  const [params, setParams] = useListParams()
  const [query, setQuery] = useSearchText(params.get('q') ?? '')
  const senza = params.get('senza') ?? ''
  const without = useMemo(() => ALLERGENS.filter((a) => senza.split(',').includes(a)), [senza])
  const pre = params.get('confronta')
  const [compare, setCompare] = useState(() => pre !== null && foodById(pre) !== undefined)
  // 'stagione' = the month's view; a search, a filter or the comparison always looks at every food.
  const cat = params.get('cat')
  const category: FoodCategory | 'stagione' | null =
    CATEGORIES.find((c) => c === cat) ?? (cat === 'tutti' || compare ? null : 'stagione')
  const setCategory = (c: FoodCategory | null) => setParams({ cat: c ?? 'tutti' })
  const [picked, setPicked] = useState<string[]>(() => (pre && foodById(pre) ? [pre] : []))
  // CU7: favourites (never for a signed-in guest).
  const guest = useGuestViewer()
  const favourites = useFavourites()
  const onlyFavourites = params.get('preferiti') === 'si'

  const [filtersOpen, setFiltersOpen] = useState(false)
  const filterCount = without.length + (onlyFavourites ? 1 : 0)
  const season = category === 'stagione' && !query.trim() && filterCount === 0 && !compare

  const categories = useMemo(() => CATEGORIES.filter((c) => FOODS.some((f) => f.category === c)), [])
  const found = useMemo(
    () =>
      searchFoods(query, { category: category === null || category === 'stagione' ? undefined : category, without }),
    [query, category, without],
  )
  const list = useMemo(
    () => (guest ? found : filterFavourites(found, favourites, onlyFavourites)),
    [guest, found, favourites, onlyFavourites],
  )

  function togglePicked(id: string) {
    setPicked((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_COMPARE ? cur : [...cur, id],
    )
  }

  function toggleAllergen(a: Allergen) {
    setParams({ senza: (without.includes(a) ? without.filter((x) => x !== a) : [...without, a]).join(',') })
  }

  return (
    <div>
      <CucinaHeader>
        <MoreMenu
          items={[
            { label: 'Calendario dei mesi', to: '/cucina/calendario' },
            {
              label: compare ? 'Chiudi il confronto' : 'Confronta alimenti',
              onSelect: () => {
                setCompare(!compare)
                setPicked([])
              },
            },
          ]}
        />
      </CucinaHeader>
      <div className="flex gap-2">
        <input
          type="search"
          aria-label="Cerca un alimento"
          placeholder="Cerca un alimento…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setParams({ q: e.target.value })
          }}
          className={`min-h-10 w-full min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`}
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
      <div className="-mx-4 mt-3 overflow-x-auto px-4 pb-1">
        <div className="flex w-max gap-2" role="group" aria-label="Categoria">
          <button
            type="button"
            aria-pressed={season}
            onClick={() => {
              setQuery('')
              setParams({ cat: null, q: null, senza: null, preferiti: null })
              setCompare(false)
            }}
            className={`${CHIP} ${FOCUS_RING} ${season ? CHIP_ON : CHIP_OFF}`}
          >
            🌱 Di stagione
          </button>
          <button
            type="button"
            aria-pressed={!season && (category === null || category === 'stagione')}
            onClick={() => setCategory(null)}
            className={`${CHIP} ${FOCUS_RING} ${
              !season && (category === null || category === 'stagione') ? CHIP_ON : CHIP_OFF
            }`}
          >
            Tutti
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(category === c ? null : c)}
              className={`${CHIP} ${FOCUS_RING} ${category === c ? CHIP_ON : CHIP_OFF}`}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>
      {filtersOpen && (
        <div className="mt-2 space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/50">
          <div className="flex flex-wrap gap-2">
            {!guest && (
              <button
                type="button"
                aria-pressed={onlyFavourites}
                onClick={() => setParams({ preferiti: onlyFavourites ? null : 'si' })}
                className={`${CHIP} ${FOCUS_RING} ${onlyFavourites ? CHIP_ON : CHIP_OFF}`}
              >
                ★ Preferiti{favourites.size > 0 ? ` (${favourites.size})` : ''}
              </button>
            )}
          </div>
          <div>
            <p className={`mb-2 ${MUTED}`}>Senza…</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Allergeni da escludere">
              {ALLERGENS.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={without.includes(a)}
                  onClick={() => toggleAllergen(a)}
                  className={`${CHIP} ${FOCUS_RING} ${without.includes(a) ? CHIP_ON : CHIP_OFF}`}
                >
                  {ALLERGEN_LABELS[a]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {season ? (
        <div className="mt-3">
          <DiStagione />
        </div>
      ) : (
        <>
          <p className={`${MUTED} mt-4`} data-testid="glossario-count">
            {list.length} {list.length === 1 ? 'alimento' : 'alimenti'}
          </p>
          {list.length === 0 ? (
            <p className="mt-2 text-sm">
              {onlyFavourites && !guest && favourites.size === 0
                ? 'Nessun preferito: apri un alimento e tocca ☆.'
                : 'Nessun alimento trovato.'}
            </p>
          ) : (
            <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
              {list.map((f) => {
                const row = (
                  <>
                    {compare && (
                      <span
                        aria-hidden="true"
                        className={`flex size-6 shrink-0 items-center justify-center rounded border text-sm ${
                          picked.includes(f.id)
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {picked.includes(f.id) ? '✓' : ''}
                      </span>
                    )}
                    <span className="text-2xl" aria-hidden="true">
                      {f.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{f.name}</span>
                      <span className={MUTED}>{CATEGORY_LABELS[f.category]}</span>
                    </span>
                    {!guest && favourites.has(f.id) && (
                      <span title="Preferito" aria-label="preferito" className="text-amber-500">
                        ★
                      </span>
                    )}
                    {inSeasonNow(f, now) && (
                      <span title="Di stagione adesso" aria-label="di stagione adesso">
                        🌱
                      </span>
                    )}
                  </>
                )
                const cls = `flex min-h-12 w-full items-center gap-3 py-2 text-left ${FOCUS_RING}`
                return (
                  <li key={f.id}>
                    {compare ? (
                      <button
                        type="button"
                        data-testid="food-row"
                        aria-pressed={picked.includes(f.id)}
                        onClick={() => togglePicked(f.id)}
                        className={cls}
                      >
                        {row}
                      </button>
                    ) : (
                      <Link
                        to={`/cucina/glossario/${f.id}`}
                        state={backTo('Alimenti')}
                        data-testid="food-row"
                        className={cls}
                      >
                        {row}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      {compare && (
        <div
          className="sticky bottom-3 mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2 pl-4 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          data-testid="compare-bar"
        >
          <span className="text-sm">
            Scegli da 2 a {MAX_COMPARE} alimenti <span className={MUTED}>({picked.length})</span>
          </span>
          {picked.length >= 2 ? (
            <Link
              to={`/cucina/glossario/confronta?ids=${picked.join(',')}`}
              className={`inline-flex min-h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white ${FOCUS_RING}`}
            >
              Confronta ({picked.length})
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex min-h-10 items-center rounded-lg bg-slate-200 px-4 text-sm font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400"
            >
              Confronta ({picked.length})
            </span>
          )}
        </div>
      )}
    </div>
  )
}

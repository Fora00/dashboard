import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { BackLink, PageHeader } from '../../components/PageHeader'
import { TEXTAREA } from '../../components/field'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import {
  favouriteIds,
  filterFavourites,
  MAX_NOTE_LENGTH,
  saveFoodNote,
  toggleFavourite,
} from '../../lib/cucinaNotesSync'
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
  monthRanges,
  portionKcal,
  searchFoods,
  seasonOf,
  STORAGE_LABELS,
  type Allergen,
  type Food,
  type FoodCategory,
  type Nutrition,
} from './foods'
import { lessonById } from './techniques'

// Glossario degli alimenti (CU3): list at /cucina/glossario, entry at /cucina/glossario/:id.
// Static typed data (foods.ts), fully offline, public.
// CU7: the owner's star and one note per food (Dexie cucinaFoodNotes, synced owner-only by
// cucinaNotesSync.ts). Shown signed out too (local-first: on the owner's devices before signing in,
// and on a friend's own device it is that device's data only, never synced); hidden from a signed-in
// guest (useGuestViewer), whose pushes the owner-only table would reject anyway.

const MAX_COMPARE = 3
const MUTED = 'text-xs text-slate-500 dark:text-slate-400'
const CHIP = 'min-h-10 rounded-lg border px-3 text-sm font-medium'
const CHIP_ON = 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100'
const CHIP_OFF =
  'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200'

/** The starred food ids, live from Dexie (empty while loading). */
function useFavourites(): Set<string> {
  const notes = useLiveQuery(() => db.cucinaFoodNotes.toArray(), [])
  return useMemo(() => favouriteIds(notes ?? []), [notes])
}

export function Glossario() {
  const [now] = useState(() => new Date().getMonth() + 1)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<FoodCategory | null>(null)
  const [without, setWithout] = useState<Allergen[]>([])
  // Compare mode (CU8): `?confronta=<id>` opens it with that food already picked. State only, no Dexie.
  const [params] = useSearchParams()
  const pre = params.get('confronta')
  const [compare, setCompare] = useState(() => pre !== null && foodById(pre) !== undefined)
  const [picked, setPicked] = useState<string[]>(() => (pre && foodById(pre) ? [pre] : []))
  // CU7: favourites (never for a signed-in guest).
  const guest = useGuestViewer()
  const favourites = useFavourites()
  const [onlyFavourites, setOnlyFavourites] = useState(false)

  const categories = useMemo(() => CATEGORIES.filter((c) => FOODS.some((f) => f.category === c)), [])
  const found = useMemo(
    () => searchFoods(query, { category: category ?? undefined, without }),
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
    setWithout((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]))
  }

  return (
    <div>
      <PageHeader
        emoji="📖"
        title="Glossario degli alimenti"
        subtitle="Come sceglierli, cucinarli, conservarli e abbinarli"
        back={{ to: '/cucina', label: 'Cucina' }}
      />
      <input
        type="search"
        aria-label="Cerca un alimento"
        placeholder="Cerca un alimento…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={`min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`}
      />
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Categoria">
        <button
          type="button"
          aria-pressed={category === null}
          onClick={() => setCategory(null)}
          className={`${CHIP} ${FOCUS_RING} ${category === null ? CHIP_ON : CHIP_OFF}`}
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
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={compare}
          onClick={() => {
            setCompare(!compare)
            setPicked([])
          }}
          className={`${CHIP} ${FOCUS_RING} ${compare ? CHIP_ON : CHIP_OFF}`}
        >
          ⚖️ Confronta
        </button>
        {!guest && (
          <button
            type="button"
            aria-pressed={onlyFavourites}
            onClick={() => setOnlyFavourites(!onlyFavourites)}
            className={`${CHIP} ${FOCUS_RING} ${onlyFavourites ? CHIP_ON : CHIP_OFF}`}
          >
            ★ Preferiti{favourites.size > 0 ? ` (${favourites.size})` : ''}
          </button>
        )}
      </div>
      <details className="mt-3 rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/50">
        <summary className={`flex min-h-10 cursor-pointer items-center px-3 text-sm font-medium ${FOCUS_RING}`}>
          Senza…{without.length > 0 ? ` (${without.length})` : ''}
        </summary>
        <div
          className="flex flex-wrap gap-2 border-t border-slate-100 p-3 dark:border-slate-800"
          role="group"
          aria-label="Allergeni da escludere"
        >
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
      </details>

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
                  <Link to={`/cucina/glossario/${f.id}`} data-testid="food-row" className={cls}>
                    {row}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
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

type Tab = 'spesa' | 'cucina' | 'conserva' | 'idee'

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {children}
    </Card>
  )
}

function Bullets({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm">
      <span className="font-medium">{label}:</span> {value}
    </p>
  )
}

function SpesaTab({ food, now }: { food: Food; now: number }) {
  const months = seasonOf(food)
  return (
    <div className="space-y-3">
      <Block title="Come sceglierlo">
        <Bullets items={food.spesa.choose} />
      </Block>
      {food.spesa.check && (
        <Block title="Da controllare">
          <Bullets items={food.spesa.check} />
        </Block>
      )}
      <Block title="Prezzo">
        <p className="text-sm">
          <span className="font-semibold" aria-label={`fascia ${food.priceBand} di 3`}>
            {'€'.repeat(food.priceBand)}
          </span>{' '}
          <span className={MUTED}>nella sua categoria ({CATEGORY_LABELS[food.category].toLowerCase()})</span>
        </p>
      </Block>
      {months && (
        <Block title="Stagione">
          <p className="text-sm" data-testid="season-months">
            {monthRanges(months)}
          </p>
          {inSeasonNow(food, now) && (
            <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">🌱 Di stagione adesso</p>
          )}
          <Link to="/cucina" className={`mt-2 inline-flex min-h-10 items-center text-sm underline ${FOCUS_RING}`}>
            Vedi la stagionalità in Cucina
          </Link>
        </Block>
      )}
    </div>
  )
}

const BAR_PARTS: { key: 'protein' | 'carbs' | 'fat' | 'fiber'; label: string; color: string }[] = [
  { key: 'protein', label: 'Proteine', color: 'bg-rose-500' },
  { key: 'carbs', label: 'Carboidrati', color: 'bg-amber-500' },
  { key: 'fat', label: 'Grassi', color: 'bg-sky-500' },
  { key: 'fiber', label: 'Fibre', color: 'bg-emerald-500' },
]

function NutritionBox({ n }: { n: Nutrition }) {
  const pk = portionKcal(n)
  return (
    <Block title="Valori nutrizionali (per 100 g)">
      <div data-testid="nutrition">
        <p>
          <span className="text-3xl font-bold" data-testid="nutrition-kcal">
            {n.kcal}
          </span>{' '}
          <span className={MUTED}>kcal</span>
        </p>
        <ul className="mt-2 space-y-1.5">
          {BAR_PARTS.map((p) => (
            <li key={p.key} className="text-sm">
              <div className="flex justify-between">
                <span>{p.label}</span>
                <span className="font-medium">{n[p.key]} g</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                <div
                  className={`h-2 rounded-full ${p.color}`}
                  style={{ width: `${Math.min(100, Math.max(n[p.key] > 0 ? 2 : 0, n[p.key]))}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
        {n.portion && (
          <p className="mt-2 text-sm" data-testid="nutrition-portion">
            <span className="font-medium">Porzione:</span> {n.portion}
            {pk !== null && <span> · circa {pk} kcal</span>}
          </p>
        )}
        <p className={`${MUTED} mt-1`}>Parte edibile, crudo. Fonte: {n.source ?? 'CREA'}.</p>
      </div>
    </Block>
  )
}

function CucinaTab({ food }: { food: Food }) {
  const c = food.cucina
  const lessons = (food.lessons ?? []).map((id) => lessonById(id)).filter((l) => l !== undefined)
  return (
    <div className="space-y-3">
      <Block title="Come cucinarlo">
        <ul className="space-y-1 text-sm">
          {c.methods.map((m) => (
            <li key={m.name}>
              {m.name}
              {m.time && <span className={MUTED}> · {m.time}</span>}
            </li>
          ))}
        </ul>
      </Block>
      {(c.dosePerPerson || c.rawToCooked || c.waste) && (
        <Block title="Quantità">
          <div className="space-y-1">
            {c.dosePerPerson && <Fact label="A persona" value={c.dosePerPerson} />}
            {c.rawToCooked && <Fact label="Da crudo a cotto" value={c.rawToCooked} />}
            {c.waste && <Fact label="Scarto" value={c.waste} />}
          </div>
        </Block>
      )}
      {lessons.length > 0 && (
        <Block title="Tecniche">
          <ul className="flex flex-wrap gap-x-2" data-testid="food-lessons">
            {lessons.map((l) => (
              <li key={l.id}>
                <Link
                  to={`/cucina/tecniche/${l.id}`}
                  className={`inline-flex min-h-10 items-center rounded-lg px-2 text-sm text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`}
                >
                  {l.emoji} {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </Block>
      )}
      {food.nutrition && <NutritionBox n={food.nutrition} />}
    </div>
  )
}

function ConservaTab({ food }: { food: Food }) {
  return (
    <div className="space-y-3">
      {food.conserva.places.map((p) => (
        <Block key={p.where} title={STORAGE_LABELS[p.where]}>
          <p className="text-sm">{p.how}</p>
          <p className="mt-1 text-sm font-medium">Dura: {p.lasts}</p>
        </Block>
      ))}
      <Block title="Come capire che è andato a male">
        <p className="text-sm">{food.conserva.spoiled}</p>
      </Block>
    </div>
  )
}

function IdeeTab({ food }: { food: Food }) {
  const i = food.idee
  return (
    <div className="space-y-3">
      <Block title="Sta bene con">
        <p className="text-sm">{i.pairsWith.join(', ')}</p>
      </Block>
      <Block title="Piatti">
        <Bullets items={i.dishes} />
      </Block>
      {i.substitutes && (
        <Block title="Non ce l’hai? Usa">
          <ul className="space-y-1 text-sm">
            {i.substitutes.map((s) => (
              <li key={s.use}>
                {s.use}
                {s.ratio && <span className={MUTED}> · {s.ratio}</span>}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  )
}

/** The star on an entry's header (CU7): 40px, local first. */
function FavouriteButton({ foodId, on }: { foodId: string; on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}
      title={on ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}
      data-testid="food-favourite"
      onClick={() => void toggleFavourite(foodId)}
      className={`flex size-10 items-center justify-center rounded-lg text-2xl ${FOCUS_RING} ${
        on ? 'text-amber-500' : 'text-slate-400 dark:text-slate-500'
      }`}
    >
      {on ? '★' : '☆'}
    </button>
  )
}

const NOTE_SAVE_MS = 800

/** "Le mie note" (CU7): one free note per food, saved on blur and after a short pause while typing. */
function NoteCard({ foodId, initial }: { foodId: string; initial: string }) {
  const pending = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function flush() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    if (pending.current === null) return
    const text = pending.current
    pending.current = null
    void saveFoodNote(foodId, text)
  }

  // Leaving the entry (or switching food) saves what was typed.
  useEffect(() => flush, [foodId]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card className="mt-3">
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">Le mie note</span>
        <textarea
          data-testid="food-note"
          defaultValue={initial}
          maxLength={MAX_NOTE_LENGTH}
          rows={3}
          placeholder="Dove lo compro, come mi piace, cosa evitare…"
          onChange={(e) => {
            pending.current = e.target.value
            if (timer.current) clearTimeout(timer.current)
            timer.current = setTimeout(flush, NOTE_SAVE_MS)
          }}
          onBlur={flush}
          className={`w-full ${TEXTAREA}`}
        />
      </label>
    </Card>
  )
}

export function GlossarioEntry() {
  const { id = '' } = useParams()
  const [now] = useState(() => new Date().getMonth() + 1)
  const [tab, setTab] = useState<Tab>('spesa')
  const food = foodById(id)
  const guest = useGuestViewer()
  // null = loaded, no row yet; undefined = still loading.
  const mine = useLiveQuery(async () => (await db.cucinaFoodNotes.get(id)) ?? null, [id])

  if (!food) {
    return (
      <div>
        <BackLink to="/cucina/glossario">Glossario</BackLink>
        <p className="text-sm">Alimento non trovato.</p>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        emoji={food.emoji}
        title={food.name}
        subtitle={CATEGORY_LABELS[food.category]}
        back={{ to: '/cucina/glossario', label: 'Glossario' }}
      >
        {!guest && <FavouriteButton foodId={food.id} on={Boolean(mine?.favourite)} />}
      </PageHeader>
      <p className="text-sm" data-testid="food-description">
        {food.description}
      </p>
      {food.allergens && food.allergens.length > 0 && (
        <p className="mt-2 text-sm" data-testid="food-allergens">
          <span className="font-medium">Allergeni:</span> {food.allergens.map((a) => ALLERGEN_LABELS[a]).join(', ')}
        </p>
      )}
      {food.varieties && food.varieties.length > 0 && (
        <Card className="mt-3">
          <h2 className="mb-2 text-sm font-semibold">Varietà</h2>
          <ul className="space-y-1 text-sm">
            {food.varieties.map((v) => (
              <li key={v.name}>
                <span className="font-medium">{v.name}</span> <span className={MUTED}>· {v.use}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Link
        to={`/cucina/glossario?confronta=${food.id}`}
        className={`mt-3 inline-flex ${CHIP} items-center ${FOCUS_RING} ${CHIP_OFF}`}
      >
        ⚖️ Confronta
      </Link>
      {!guest && mine !== undefined && <NoteCard key={food.id} foodId={food.id} initial={mine?.note ?? ''} />}
      <div className="mt-4">
        <SegmentedTabs
          label="Sezione"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'spesa', label: 'Spesa' },
            { id: 'cucina', label: 'Cucina' },
            { id: 'conserva', label: 'Conserva' },
            { id: 'idee', label: 'Idee' },
          ]}
        />
      </div>
      <div className="mt-4">
        {tab === 'spesa' && <SpesaTab food={food} now={now} />}
        {tab === 'cucina' && <CucinaTab food={food} />}
        {tab === 'conserva' && <ConservaTab food={food} />}
        {tab === 'idee' && <IdeeTab food={food} />}
      </div>
    </div>
  )
}

const TH = 'border-b border-slate-200 p-2 text-left align-top font-semibold dark:border-slate-700'
const TD = 'border-b border-slate-100 p-2 align-top dark:border-slate-800'
const STICKY = 'sticky left-0 z-10 bg-white dark:bg-slate-950'

function CompareRow({ label, cells }: { label: string; cells: ReactNode[] }) {
  return (
    <tr>
      <th scope="row" className={`${TH} ${STICKY} min-w-24 text-xs`}>
        {label}
      </th>
      {cells.map((c, i) => (
        <td key={i} className={`${TD} min-w-40`}>
          {c}
        </td>
      ))}
    </tr>
  )
}

export function GlossarioConfronto() {
  const [params] = useSearchParams()
  const [now] = useState(() => new Date().getMonth() + 1)
  const foods = (params.get('ids') ?? '')
    .split(',')
    .map((id) => foodById(id))
    .filter((f) => f !== undefined)
    .slice(0, MAX_COMPARE)
  const back = { to: '/cucina/glossario', label: 'Glossario' }

  if (foods.length < 2) {
    return (
      <div>
        <PageHeader emoji="⚖️" title="Confronto" back={back} />
        <p className="text-sm">Scegli almeno due alimenti da confrontare.</p>
        <Link
          to="/cucina/glossario"
          className={`mt-2 inline-flex min-h-10 items-center text-sm underline ${FOCUS_RING}`}
        >
          Torna al glossario
        </Link>
      </div>
    )
  }

  const dash = <span className={MUTED}>—</span>
  return (
    <div>
      <PageHeader emoji="⚖️" title="Confronto" subtitle={foods.map((f) => f.name).join(' · ')} back={back} />
      <div className="overflow-x-auto" data-testid="compare-scroll">
        <table className="w-full border-separate border-spacing-0 text-sm" data-testid="compare-table">
          <thead>
            <tr>
              <th className={`${TH} ${STICKY}`} scope="col">
                <span className="sr-only">Voce</span>
              </th>
              {foods.map((f) => (
                <th key={f.id} scope="col" className={`${TH} min-w-40`} data-testid="compare-col">
                  <Link
                    to={`/cucina/glossario/${f.id}`}
                    className={`inline-flex min-h-10 items-center gap-1 ${FOCUS_RING}`}
                  >
                    <span className="text-xl" aria-hidden="true">
                      {f.emoji}
                    </span>
                    {f.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <CompareRow label="Categoria" cells={foods.map((f) => CATEGORY_LABELS[f.category])} />
            <CompareRow
              label="Prezzo"
              cells={foods.map((f) => (
                <span key={f.id} aria-label={`fascia ${f.priceBand} di 3`}>
                  {'€'.repeat(f.priceBand)}
                </span>
              ))}
            />
            <CompareRow
              label="Stagione"
              cells={foods.map((f) => {
                const m = seasonOf(f)
                return m ? (
                  <span key={f.id}>
                    {monthRanges(m)}
                    {inSeasonNow(f, now) && ' 🌱'}
                  </span>
                ) : (
                  dash
                )
              })}
            />
            <CompareRow
              label="Energia (100 g)"
              cells={foods.map((f) => (f.nutrition ? <b key={f.id}>{f.nutrition.kcal} kcal</b> : dash))}
            />
            {BAR_PARTS.map((p) => (
              <CompareRow
                key={p.key}
                label={p.label}
                cells={foods.map((f) => (f.nutrition ? `${f.nutrition[p.key]} g` : dash))}
              />
            ))}
            <CompareRow
              label="Porzione"
              cells={foods.map((f) => {
                const n = f.nutrition
                if (!n?.portion) return dash
                const pk = portionKcal(n)
                return `${n.portion}${pk !== null ? ` (~${pk} kcal)` : ''}`
              })}
            />
            <CompareRow
              label="Cotture"
              cells={foods.map((f) => (
                <ul key={f.id} className="space-y-1">
                  {f.cucina.methods.map((m) => (
                    <li key={m.name}>
                      {m.name}
                      {m.time && <span className={MUTED}> · {m.time}</span>}
                    </li>
                  ))}
                </ul>
              ))}
            />
            <CompareRow
              label="Conservazione"
              cells={foods.map((f) => (
                <ul key={f.id} className="space-y-1">
                  {f.conserva.places.map((p) => (
                    <li key={p.where}>
                      <span className="font-medium">{STORAGE_LABELS[p.where]}</span>
                      <span className={MUTED}> · {p.lasts}</span>
                    </li>
                  ))}
                </ul>
              ))}
            />
            <CompareRow
              label="Allergeni"
              cells={foods.map((f) =>
                f.allergens && f.allergens.length > 0 ? f.allergens.map((a) => ALLERGEN_LABELS[a]).join(', ') : dash,
              )}
            />
          </tbody>
        </table>
      </div>
    </div>
  )
}

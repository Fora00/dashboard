import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { Fold, FOLD_CARD } from '../../components/Fold'
import { FOCUS_RING } from '../../components/focus'
import { MoreMenu } from '../../components/MoreMenu'
import { BackLink, PageHeader } from '../../components/PageHeader'
import { TEXTAREA } from '../../components/field'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { MUTED } from '../../components/text'
import { MAX_NOTE_LENGTH, saveFoodNote, toggleFavourite } from '../../lib/cucinaNotesSync'
import { db } from '../../lib/db'
import { SOLO_PAGE } from '../../lib/soloPage'
import { useGuestViewer } from '../../lib/useGuestViewer'
import {
  ALLERGEN_LABELS,
  CATEGORY_LABELS,
  foodById,
  foodBySeasonalName,
  inSeasonNow,
  monthRanges,
  portionKcal,
  seasonOf,
  STORAGE_LABELS,
  type Food,
  type Nutrition,
} from './foods'
import { BAR_PARTS, CHIP, CHIP_OFF } from './glossarioKit'
import { backTo, useBack } from '../../lib/listState'
import { manualCategory } from './manual'
import { recipesWithFood } from './recipeFoods'
import { PRODUCTS } from './seasonal'
import { lessonById } from './techniques'

// One food of the glossary: /cucina/glossario/:id (tabs Spesa, Cucina, Conserva, Idee; star and note, CU7).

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
  const product = PRODUCTS.find((p) => foodBySeasonalName(p.name)?.id === food.id)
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
      {food.varieties && food.varieties.length > 0 && (
        <Block title="Varietà">
          <ul className="space-y-1 text-sm">
            {food.varieties.map((v) => (
              <li key={v.name}>
                <span className="font-medium">{v.name}</span> <span className={MUTED}>· {v.use}</span>
              </li>
            ))}
          </ul>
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
          {product?.trentino && (
            <p className="mt-1 text-sm">🏔️ Del Trentino{product.note ? `: ${product.note}` : ''}</p>
          )}
          <Link
            to="/cucina/calendario"
            className={`mt-2 inline-flex min-h-10 items-center text-sm underline ${FOCUS_RING}`}
          >
            Calendario dei mesi
          </Link>
        </Block>
      )}
    </div>
  )
}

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
                  state={backTo(food.name)}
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

function IdeeTab({ food, guest }: { food: Food; guest: boolean }) {
  const i = food.idee
  return (
    <div className="space-y-3">
      {!guest && !SOLO_PAGE && <MyRecipes foodId={food.id} name={food.name} />}
      <Block title="Piatti">
        <Bullets items={i.dishes} />
        {!SOLO_PAGE && (
          <Link
            to={`/cucina/ingredienti?con=${food.id}`}
            className={`mt-3 inline-flex ${CHIP} items-center ${FOCUS_RING} ${CHIP_OFF}`}
          >
            🧺 Con altri ingredienti
          </Link>
        )}
      </Block>
      <Block title="Sta bene con">
        <p className="text-sm">{i.pairsWith.join(', ')}</p>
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
        on ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'
      }`}
    >
      {on ? '★' : '☆'}
    </button>
  )
}

/** The owner's recipes that use this food (CU14). */
function MyRecipes({ foodId, name }: { foodId: string; name: string }) {
  const recipes = useLiveQuery(async () => recipesWithFood(foodId, await db.cucinaRecipes.toArray()), [foodId])
  if (!recipes?.length) return null
  return (
    <Card data-testid="food-recipes">
      <h3 className="mb-1 text-sm font-semibold">Le mie ricette</h3>
      <ul className="flex flex-wrap gap-x-2">
        {recipes.map((r) => (
          <li key={r.id}>
            <Link
              to={`/cucina/ricettario/${r.id}`}
              state={backTo(name)}
              className={`inline-flex min-h-10 items-center rounded-lg px-2 text-sm text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`}
            >
              {r.name}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** The owner's cards of the Manuale about this food (CU21), under every tab. */
function MyCards({ foodId, name }: { foodId: string; name: string }) {
  const cards = useLiveQuery(() => db.cucinaManual.where('foodId').equals(foodId).sortBy('title'), [foodId])
  if (!cards?.length) return null
  return (
    <Card className="mt-4" data-testid="food-manual">
      <h3 className="mb-1 text-sm font-semibold">Nel mio Manuale</h3>
      <ul className="flex flex-wrap gap-x-2">
        {cards.map((c) => (
          <li key={c.id}>
            <Link
              to={`/cucina/manuale/${c.id}`}
              state={backTo(name)}
              className={`inline-flex min-h-10 items-center rounded-lg px-2 text-sm text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`}
            >
              {manualCategory(c.category).emoji} {c.title}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

const NOTE_SAVE_MS = 800

const shortNote = (note: string) => (note.length > 24 ? `${note.slice(0, 24).trimEnd()}…` : note)

/** "Le mie note" (CU7): one free note per food, saved on blur and after a short pause while typing. */
function NoteField({ foodId, initial }: { foodId: string; initial: string }) {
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
    <textarea
      aria-label="Le mie note"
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
  )
}

export function GlossarioEntry() {
  const { id = '' } = useParams()
  const [now] = useState(() => new Date().getMonth() + 1)
  const [tab, setTab] = useState<Tab>('spesa')
  const food = foodById(id)
  const guest = useGuestViewer()
  const back = useBack({ to: '/cucina/glossario', label: 'Alimenti' })
  // null = loaded, no row yet; undefined = still loading.
  const mine = useLiveQuery(async () => (await db.cucinaFoodNotes.get(id)) ?? null, [id])

  if (!food) {
    return (
      <div>
        <BackLink to="/cucina/glossario">Alimenti</BackLink>
        <p className="text-sm">Alimento non trovato.</p>
      </div>
    )
  }

  return (
    <div>
      <PageHeader emoji={food.emoji} title={food.name} subtitle={CATEGORY_LABELS[food.category]} back={back}>
        <div className="flex items-center gap-1">
          {!guest && <FavouriteButton foodId={food.id} on={Boolean(mine?.favourite)} />}
          <MoreMenu items={[{ label: 'Confronta con altri', to: `/cucina/glossario?confronta=${food.id}` }]} />
        </div>
      </PageHeader>
      <p className="text-sm" data-testid="food-description">
        {food.description}
      </p>
      {food.allergens && food.allergens.length > 0 && (
        <p className="mt-2 text-sm" data-testid="food-allergens">
          <span className="font-medium">Allergeni:</span> {food.allergens.map((a) => ALLERGEN_LABELS[a]).join(', ')}
        </p>
      )}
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
        {tab === 'idee' && <IdeeTab food={food} guest={guest} />}
      </div>
      {!guest && !SOLO_PAGE && <MyCards foodId={food.id} name={food.name} />}
      {!guest && mine !== undefined && (
        <div className={`mt-4 ${FOLD_CARD}`}>
          <Fold key={food.id} title="Le mie note" summary={mine?.note ? shortNote(mine.note) : 'nessuna'}>
            <NoteField foodId={food.id} initial={mine?.note ?? ''} />
          </Fold>
        </div>
      )}
    </div>
  )
}

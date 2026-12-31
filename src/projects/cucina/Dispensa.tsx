import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { INPUT } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { Snackbar } from '../../components/Snackbar'
import { SectionTitle } from '../../components/SectionTitle'
import { MUTED } from '../../components/text'
import {
  addToPantry,
  addToShopping,
  markBought,
  MAX_PANTRY_NAME,
  otherId,
  removeFromPantry,
  restorePantryItem,
  setPantryExpiry,
  setPantryStatus,
} from '../../lib/cucinaPantrySync'
import { db, type PantryItem, type PantryStatus } from '../../lib/db'
import { shareOrCopy } from '../../lib/share'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { useToday } from '../../lib/useToday'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { CucinaHeader, DispensaTabs } from './CucinaHeader'
import { foodById } from './foods'
import { CHIP, CHIP_OFF, CHIP_ON } from './glossarioKit'
import { backTo } from '../../lib/listState'
import { normalize } from './normalize'
import { expiring, expiryText, pantryEmoji, pantryGroups, pantryName, shoppingText, toBuy } from './pantry'
import { suggestFoods } from './withFoods'

// /cucina/dispensa (CU16): what is in the house, in three states, and the shopping list that
// comes out of it. The owner's data: signed out it is this device's, a signed-in guest sees none.

const STATUSES: readonly { id: PantryStatus; label: string; mark: string }[] = [
  { id: 'ok', label: 'c’è', mark: 'C’è' },
  { id: 'low', label: 'sta finendo', mark: 'Poco' },
  { id: 'out', label: 'finito', mark: 'Finito' },
]

type Act = (item: PantryItem) => void

/** C’è / Poco / Finito, on a row and on a search result. */
function StateButtons({ item, onFinish }: { item: PantryItem; onFinish: Act }) {
  const name = pantryName(item)
  return (
    <span className="flex shrink-0 gap-1" role="group" aria-label={`Stato di ${name}`}>
      {STATUSES.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-pressed={item.status === s.id}
          aria-label={`${name}: ${s.label}`}
          onClick={() => {
            if (item.status === s.id) return
            if (s.id === 'out') onFinish(item)
            else void setPantryStatus(item.id, s.id)
          }}
          className={`min-h-10 rounded-lg border px-2 text-xs font-medium ${FOCUS_RING} ${item.status === s.id ? CHIP_ON : CHIP_OFF}`}
        >
          {s.mark}
        </button>
      ))}
    </span>
  )
}

/** One field to add and to find: what is listed shows its state, what is new can be here or to buy. */
function AddField({
  items,
  onAdd,
  onFinish,
}: {
  items: readonly PantryItem[]
  onAdd: (name: string, foodId: string | null, status: 'ok' | 'out') => void
  onFinish: Act
}) {
  const [query, setQuery] = useState('')
  const name = query.trim()
  const byId = useMemo(() => new Map(items.map((p) => [p.id, p])), [items])
  const q = normalize(query)
  // Things without a page in Alimenti are found among the rows.
  const others = q ? items.filter((p) => !foodById(p.id) && normalize(p.name).includes(q)) : []
  const results = [
    ...others.map((p) => ({ id: p.id, name: p.name, emoji: '📦' })),
    ...suggestFoods(query, []).map((f) => ({ id: f.id, name: f.name, emoji: f.emoji })),
  ]
  const exact = results.find((r) => normalize(r.name) === normalize(name))
  const free = otherId(name)

  function add(label: string, foodId: string | null, status: 'ok' | 'out') {
    onAdd(label, foodId, status)
    setQuery('')
  }
  const addButtons = (label: string, foodId: string | null) => (
    <span className="flex shrink-0 gap-1">
      <button
        type="button"
        aria-label={`Aggiungi «${label}»`}
        onClick={() => add(label, foodId, 'ok')}
        className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}
      >
        C’è
      </button>
      <button
        type="button"
        aria-label={`Da comprare: ${label}`}
        onClick={() => add(label, foodId, 'out')}
        className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}
      >
        Da comprare
      </button>
    </span>
  )
  return (
    <form
      className="mb-6"
      onSubmit={(e) => {
        e.preventDefault()
        // Return acts only when there is no doubt: "pom" is not Pomelo.
        const sure = exact ?? (results.length === 1 ? results[0] : undefined)
        if (sure && !byId.has(sure.id)) add(sure.name, sure.id, 'ok')
        else if (results.length === 0 && free) add(name, null, 'ok')
      }}
    >
      <input
        type="search"
        aria-label="Cerca o aggiungi alla dispensa"
        placeholder="Cerca o aggiungi…"
        autoComplete="off"
        maxLength={MAX_PANTRY_NAME}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={INPUT}
      />
      {name && (
        <Card className="mt-2 !p-0">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800" aria-label="Trovati">
            {results.map((r) => {
              const item = byId.get(r.id)
              return (
                <li
                  key={r.id}
                  data-testid="pantry-found"
                  className="flex min-h-12 items-center gap-2 px-4 py-1 text-sm"
                >
                  <span aria-hidden="true" className="text-xl">
                    {r.emoji}
                  </span>
                  <span className="min-w-0 flex-1 font-medium break-words">{r.name}</span>
                  {item ? <StateButtons item={item} onFinish={onFinish} /> : addButtons(r.name, r.id)}
                </li>
              )
            })}
            {!exact && free && (
              <li className="flex min-h-12 items-center gap-2 px-4 py-1 text-sm">
                <span className="min-w-0 flex-1 break-words">«{name}»</span>
                {addButtons(name, null)}
              </li>
            )}
          </ul>
        </Card>
      )}
    </form>
  )
}

/** The name of a thing in the pantry: a link to its page in Alimenti, plain text when it has none (`altro-`). */
function FoodName({ item, className = '' }: { item: PantryItem; className?: string }) {
  const name = pantryName(item)
  if (!foodById(item.id)) return <span className={`font-medium ${className}`}>{name}</span>
  return (
    <Link
      to={`/cucina/glossario/${item.id}`}
      state={backTo('Dispensa')}
      className={`inline-flex min-h-10 items-center rounded font-medium underline decoration-slate-300 underline-offset-4 dark:decoration-slate-600 ${FOCUS_RING} ${className}`}
    >
      {name}
    </Link>
  )
}

function BuyRow({ item, onBought, onRemove }: { item: PantryItem; onBought: Act; onRemove: Act }) {
  const [open, setOpen] = useState(false)
  const name = pantryName(item)
  return (
    <li data-testid="to-buy" className="px-4 py-1 text-sm">
      <div className="flex min-h-12 items-center gap-2">
        <span aria-hidden="true" className="text-xl">
          {pantryEmoji(item)}
        </span>
        <span className="min-w-0 flex-1 break-words">
          <FoodName item={item} />
          {item.status === 'low' && <span className={MUTED}> · sta finendo</span>}
        </span>
        <button
          type="button"
          aria-label={`Preso: ${name}`}
          onClick={() => onBought(item)}
          className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}
        >
          Preso
        </button>
        <OpenArrow open={open} label={`${name}: altro`} onClick={() => setOpen(!open)} />
      </div>
      {open && (
        <div className="flex items-center gap-3 pb-2">
          <Button variant="danger" onClick={() => onRemove(item)}>
            Togli
          </Button>
          <span className={MUTED}>Non serve più: esce anche dalla dispensa.</span>
        </div>
      )}
    </li>
  )
}

function OpenArrow({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={label}
      onClick={onClick}
      className={`-mr-3 flex size-10 shrink-0 items-center justify-center rounded-lg ${MUTED} ${FOCUS_RING}`}
    >
      {open ? '▴' : '▾'}
    </button>
  )
}

function ToBuy({ items, onBought, onRemove }: { items: readonly PantryItem[]; onBought: Act; onRemove: Act }) {
  const [message, setMessage] = useState('')
  const list = toBuy(items)
  if (list.length === 0) return null
  async function share() {
    try {
      const outcome = await shareOrCopy(shoppingText(items), { title: 'Spesa' })
      setMessage(outcome === 'copied' ? 'Copiato' : '')
    } catch {
      setMessage('Copia non riuscita')
    }
  }
  return (
    <section className="mb-6">
      <SectionTitle>Da comprare · {list.length}</SectionTitle>
      <Card className="!p-0">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((p) => (
            <BuyRow key={p.id} item={p} onBought={onBought} onRemove={onRemove} />
          ))}
        </ul>
      </Card>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" onClick={() => void share()} className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}>
          Copia o condividi l’elenco
        </button>
        <span role="status" className={MUTED}>
          {message}
        </span>
      </div>
    </section>
  )
}

function Row({ item, today, onFinish, onRemove }: { item: PantryItem; today: string; onFinish: Act; onRemove: Act }) {
  const [open, setOpen] = useState(false)
  const name = pantryName(item)
  return (
    <li data-testid="pantry-item" className="px-4 py-1 text-sm">
      <div className="flex min-h-12 items-center gap-2">
        <span aria-hidden="true" className="text-xl">
          {pantryEmoji(item)}
        </span>
        <span className="min-w-0 flex-1 break-words">
          <FoodName item={item} />
          {item.expires && <span className={`block ${MUTED}`}>{expiryText(item.expires, today)}</span>}
        </span>
        <StateButtons item={item} onFinish={onFinish} />
        <OpenArrow open={open} label={`${name}: dettagli`} onClick={() => setOpen(!open)} />
      </div>
      {open && (
        <div className="flex flex-wrap items-end gap-2 pb-2">
          <label className={`flex flex-col gap-1 ${MUTED}`}>
            Scadenza
            <input
              type="date"
              value={item.expires ?? ''}
              onChange={(e) => void setPantryExpiry(item.id, e.target.value)}
              className={`${INPUT} !w-auto`}
            />
          </label>
          <Button variant="danger" onClick={() => onRemove(item)}>
            Togli
          </Button>
        </div>
      )}
    </li>
  )
}

export function Dispensa() {
  const guest = useGuestViewer()
  const today = useToday()
  const items = useLiveQuery(() => db.cucinaPantry.toArray(), [])
  const { pending, trigger, confirmUndo } = useUndoSnackbar()

  async function finish(item: PantryItem) {
    await setPantryStatus(item.id, 'out')
    trigger(`${pantryName(item)}: finito`, () => restorePantryItem(item))
  }
  async function remove(item: PantryItem) {
    await removeFromPantry(item.id)
    trigger(`${pantryName(item)}: tolto dalla dispensa`, () => restorePantryItem(item))
  }

  async function bought(item: PantryItem) {
    await markBought(item.id)
    trigger(`${pantryName(item)}: preso`, () => restorePantryItem(item))
  }
  async function add(name: string, foodId: string | null, status: 'ok' | 'out') {
    const id = foodId ?? otherId(name)
    if (!id) return
    const before = await db.cucinaPantry.get(id)
    await (status === 'ok' ? addToPantry : addToShopping)(name, foodId)
    trigger(`${name}: ${status === 'ok' ? 'in dispensa' : 'in Da comprare'}`, () =>
      before ? restorePantryItem(before) : removeFromPantry(id),
    )
  }

  if (guest) {
    return (
      <div>
        <CucinaHeader />
        <EmptyState
          emoji="🥫"
          title="La dispensa è personale"
          hint="Alimenti, Cosa ci faccio e Tecniche sono aperti a tutti."
        />
      </div>
    )
  }

  const soon = expiring(items ?? [], today)
  return (
    <div>
      <CucinaHeader />
      <DispensaTabs />
      {items && (
        <>
          <AddField items={items} onAdd={(n, id, s) => void add(n, id, s)} onFinish={(x) => void finish(x)} />
          {items.length === 0 && (
            <EmptyState emoji="🥫" title="Dispensa vuota" hint="Aggiungi quello che hai in casa, un nome alla volta." />
          )}
          <ToBuy items={items} onBought={(x) => void bought(x)} onRemove={(x) => void remove(x)} />
          {soon.length > 0 && (
            <section className="mb-6" data-testid="expiring">
              <SectionTitle>Da usare presto</SectionTitle>
              <ul className="space-y-1 text-sm">
                {soon.map((p) => (
                  <li key={p.id}>
                    {pantryEmoji(p)} <FoodName item={p} />{' '}
                    <span className={MUTED}>{expiryText(p.expires!, today)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {pantryGroups(items).map((g) => (
            <section key={g.id} className="mb-4">
              <SectionTitle as="h3">{g.label}</SectionTitle>
              <Card className="!p-0">
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {g.items.map((p) => (
                    <Row
                      key={p.id}
                      item={p}
                      today={today}
                      onFinish={(x) => void finish(x)}
                      onRemove={(x) => void remove(x)}
                    />
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </>
      )}
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}

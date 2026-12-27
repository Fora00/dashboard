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
  markBought,
  MAX_PANTRY_NAME,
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

function AddField({ items }: { items: readonly PantryItem[] }) {
  const [query, setQuery] = useState('')
  const name = query.trim()
  // What is already there is not offered again; what is finished is (adding it = it is back).
  const there = useMemo(() => items.filter((p) => p.status === 'ok').flatMap((p) => foodById(p.id) ?? []), [items])
  const found = useMemo(() => suggestFoods(query, there), [query, there])
  const exact = found.find((f) => normalize(f.name) === normalize(name))
  const known = there.some((f) => normalize(f.name) === normalize(name))

  function add(label: string, foodId: string | null) {
    void addToPantry(label, foodId)
    setQuery('')
  }
  return (
    <form
      className="mb-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (known) setQuery('')
        else if (exact) add(exact.name, exact.id)
        else if (name) add(name, null)
      }}
    >
      <input
        type="search"
        aria-label="Aggiungi alla dispensa"
        placeholder="Aggiungi alla dispensa…"
        autoComplete="off"
        maxLength={MAX_PANTRY_NAME}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={INPUT}
      />
      {name && (
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Da aggiungere">
          {found.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => add(f.name, f.id)}
              className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}
            >
              {f.emoji} {f.name}
            </button>
          ))}
          {!exact && !known && (
            <button type="button" onClick={() => add(name, null)} className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}>
              Aggiungi «{name}»
            </button>
          )}
          {known && <p className="text-sm">C’è già.</p>}
        </div>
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
      className={`inline-flex min-h-10 items-center rounded font-medium underline decoration-slate-300 underline-offset-4 dark:decoration-slate-600 ${FOCUS_RING} ${className}`}
    >
      {name}
    </Link>
  )
}

function ToBuy({ items }: { items: readonly PantryItem[] }) {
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
            <li key={p.id} data-testid="to-buy" className="flex min-h-12 items-center gap-3 px-4 py-1 text-sm">
              <span aria-hidden="true" className="text-xl">
                {pantryEmoji(p)}
              </span>
              <span className="min-w-0 flex-1 break-words">
                <FoodName item={p} />
                {p.status === 'low' && <span className={MUTED}> · sta finendo</span>}
              </span>
              <button
                type="button"
                aria-label={`Preso: ${pantryName(p)}`}
                onClick={() => void markBought(p.id)}
                className={`${CHIP} ${FOCUS_RING} ${CHIP_OFF}`}
              >
                ✓ Preso
              </button>
            </li>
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

function Row({
  item,
  today,
  onFinish,
  onRemove,
}: {
  item: PantryItem
  today: string
  onFinish: () => void
  onRemove: () => void
}) {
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
        <span className="flex shrink-0 gap-1" role="group" aria-label={`Stato di ${name}`}>
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={item.status === s.id}
              aria-label={`${name}: ${s.label}`}
              onClick={() => (s.id === 'out' ? onFinish() : void setPantryStatus(item.id, s.id))}
              className={`min-h-10 rounded-lg border px-2 text-xs font-medium ${FOCUS_RING} ${item.status === s.id ? CHIP_ON : CHIP_OFF}`}
            >
              {s.mark}
            </button>
          ))}
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${name}: dettagli`}
          onClick={() => setOpen(!open)}
          className={`-mr-3 flex size-10 shrink-0 items-center justify-center rounded-lg ${MUTED} ${FOCUS_RING}`}
        >
          {open ? '▴' : '▾'}
        </button>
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
          <Button variant="danger" onClick={onRemove}>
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
          <AddField items={items} />
          {items.length === 0 && (
            <EmptyState emoji="🥫" title="Dispensa vuota" hint="Aggiungi quello che hai in casa, un nome alla volta." />
          )}
          <ToBuy items={items} />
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
                      onFinish={() => void finish(p)}
                      onRemove={() => void remove(p)}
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

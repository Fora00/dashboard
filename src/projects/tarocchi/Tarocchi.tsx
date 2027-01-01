import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type TarotReading } from '../../lib/db'
import {
  MAX_NOTES_LENGTH,
  MAX_QUESTION_LENGTH,
  addReading,
  deleteReading,
  newReading,
  restoreReading,
  saveReading,
  sync,
  updateReadingNotes,
} from '../../lib/tarocchiSync'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Chip } from '../../components/Chip'
import { CollapsibleSection } from '../../components/CollapsibleSection'
import { EmptyState } from '../../components/EmptyState'
import { INPUT, TEXTAREA } from '../../components/field'
import { FOCUS_RING, FOCUS_RING_INSET } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { SectionTitle } from '../../components/SectionTitle'
import { Snackbar } from '../../components/Snackbar'
import { CARDS, cardImage, yesNoAnswer } from './cards'
import { DEFAULT_SPREAD, SPREADS, cardFrequency, drawCards, spreadById, type SpreadId } from './spreads'

// Tarocchi (/tarocchi): the 22 Major Arcana. Pick a spread (one card by
// default), optionally write a question, draw. Or "Scegli tu": tap a card and
// its orientation (a card pulled from a real deck) to read its meaning at
// once, and save it to the diary if you want. Every draw is saved to the diary
// (owner-only sync, tarocchiSync.ts) with room for notes, unless it is for
// someone else: that one stays on the page and is gone with it. Meanings are
// written in cards.ts: no AI, works offline and signed out.

const ANSWER_STYLE: Record<string, string> = {
  sì: 'text-emerald-700 dark:text-emerald-300',
  no: 'text-rose-700 dark:text-rose-300',
  forse: 'text-amber-700 dark:text-amber-300',
}

function formatWhen(ms: number): string {
  return new Date(ms).toLocaleString('it-IT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function CardFace({ id, reversed, big }: { id: number; reversed: boolean; big: boolean }) {
  const card = CARDS[id]
  if (!card) return null
  return (
    <img
      src={cardImage(id)}
      alt={`${card.name}${reversed ? ' (rovesciata)' : ''}`}
      width={320}
      height={550}
      loading="lazy"
      className={`${big ? 'w-36 sm:w-44' : 'w-20 sm:w-24'} h-auto shrink-0 rounded-lg shadow-md ${reversed ? 'rotate-180' : ''}`}
    />
  )
}

function CardMeaning({ id, reversed }: { id: number; reversed: boolean }) {
  const card = CARDS[id]
  if (!card) return null
  return (
    <>
      <p className="text-base font-semibold">
        {card.roman} · {card.name}
        {reversed && <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400"> (rovesciata)</span>}
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{card.keywords.join(' · ')}</p>
      <p className="text-slate-700 dark:text-slate-200">{reversed ? card.reversed : card.upright}</p>
    </>
  )
}

function ReadingView({ reading, saved = true }: { reading: TarotReading; saved?: boolean }) {
  const spread = spreadById(reading.spread)
  const single = reading.cards.length === 1
  const first = CARDS[reading.cards[0] ?? -1]
  const answer = reading.spread === 'yesno' && first ? yesNoAnswer(first, reading.reversed[0] ?? false) : null
  return (
    <div className="space-y-3">
      {reading.question && <p className="text-sm italic text-slate-600 dark:text-slate-300">“{reading.question}”</p>}
      {answer && (
        <p className="text-center text-3xl font-bold">
          <span className={ANSWER_STYLE[answer]}>{answer.toUpperCase()}</span>
        </p>
      )}
      <ol className="space-y-3">
        {reading.cards.map((id, i) => {
          const card = CARDS[id]
          if (!card) return null
          const reversed = reading.reversed[i] ?? false
          const position = spread.positions[i]
          return (
            <li key={i} className={`flex gap-3 ${single ? 'flex-col items-center sm:flex-row sm:items-start' : ''}`}>
              <CardFace id={id} reversed={reversed} big={single} />
              <div className="min-w-0 space-y-1 text-sm">
                {position && (
                  <p className="text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                    {position.label}
                    <span className="ml-1 font-normal normal-case tracking-normal text-slate-500 dark:text-slate-400">
                      {position.hint}
                    </span>
                  </p>
                )}
                <CardMeaning id={id} reversed={reversed} />
              </div>
            </li>
          )
        })}
      </ol>
      {saved && (
        <label className="block text-sm">
          <span className="mb-1 block text-slate-500 dark:text-slate-400">Note</span>
          <textarea
            key={reading.id}
            defaultValue={reading.notes}
            maxLength={MAX_NOTES_LENGTH}
            rows={3}
            placeholder="Cosa ti dice questa lettura…"
            aria-label="Note della lettura"
            className={`w-full ${TEXTAREA}`}
            onBlur={(e) => void updateReadingNotes(reading.id, e.target.value)}
          />
        </label>
      )}
    </div>
  )
}

export function Tarocchi() {
  const readings = useLiveQuery(() => db.tarotReadings.orderBy('createdAt').reverse().toArray())
  const [spread, setSpread] = useState<SpreadId>(DEFAULT_SPREAD)
  const [question, setQuestion] = useState('')
  const [mode, setMode] = useState<'draw' | 'pick'>('draw')
  const [picked, setPicked] = useState<number | null>(null)
  const [pickedReversed, setPickedReversed] = useState(false)
  const [currentId, setCurrentId] = useState<string | null>(null)
  // Drawn for someone else: shown, never written, until "Salva nel diario".
  const [forOther, setForOther] = useState(false)
  const [unsaved, setUnsaved] = useState<TarotReading | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [showFrequent, setShowFrequent] = useState(false)
  const { pending, trigger, confirmUndo } = useUndoSnackbar()

  const current = unsaved ?? (currentId ? readings?.find((r) => r.id === currentId) : undefined)
  const past = (readings ?? []).filter((r) => r.id !== currentId)
  const frequent = cardFrequency(readings ?? []).slice(0, 5)

  async function draw(e: FormEvent) {
    e.preventDefault()
    if (mode === 'pick') {
      if (picked === null) return
      const reading = await addReading('one', question, { cards: [picked], reversed: [pickedReversed] })
      setQuestion('')
      setPicked(null)
      setPickedReversed(false)
      setUnsaved(null)
      setCurrentId(reading.id)
      return
    }
    const cards = drawCards(spreadById(spread))
    if (forOther) {
      setUnsaved(newReading(spread, question, cards))
      setCurrentId(null)
    } else {
      const reading = await addReading(spread, question, cards)
      setUnsaved(null)
      setCurrentId(reading.id)
    }
    setQuestion('')
  }

  async function keep(reading: TarotReading) {
    await saveReading(reading)
    setCurrentId(reading.id)
    setUnsaved(null)
  }

  function closeCurrent() {
    setCurrentId(null)
    setUnsaved(null)
  }

  async function remove(reading: TarotReading) {
    if (openId === reading.id) setOpenId(null)
    if (currentId === reading.id) setCurrentId(null)
    await deleteReading(reading.id)
    trigger('Lettura eliminata', () => restoreReading(reading))
  }

  return (
    <div className="max-w-3xl pb-24">
      <PageHeader sync={sync} emoji="🔮" title="Tarocchi" />

      <Card className="mb-6">
        <form onSubmit={(e) => void draw(e)} className="space-y-3">
          <div role="radiogroup" aria-label="Modo" className="flex flex-wrap gap-2">
            <Chip
              toggle={false}
              role="radio"
              aria-checked={mode === 'draw'}
              active={mode === 'draw'}
              onClick={() => setMode('draw')}
            >
              🔮 Pesca a caso
            </Chip>
            <Chip
              toggle={false}
              role="radio"
              aria-checked={mode === 'pick'}
              active={mode === 'pick'}
              onClick={() => setMode('pick')}
            >
              🃏 Scegli tu
            </Chip>
          </div>
          {mode === 'draw' ? (
            <div role="radiogroup" aria-label="Stesa" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {SPREADS.map((s) => (
                <Chip
                  key={s.id}
                  toggle={false}
                  role="radio"
                  aria-checked={spread === s.id}
                  active={spread === s.id}
                  onClick={() => setSpread(s.id)}
                >
                  {s.name}
                  {s.positions.length > 1 && ` · ${s.positions.length}`}
                </Chip>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div role="radiogroup" aria-label="Verso" className="flex flex-wrap gap-2">
                <Chip
                  toggle={false}
                  role="radio"
                  aria-checked={!pickedReversed}
                  active={!pickedReversed}
                  onClick={() => setPickedReversed(false)}
                >
                  Dritta
                </Chip>
                <Chip
                  toggle={false}
                  role="radio"
                  aria-checked={pickedReversed}
                  active={pickedReversed}
                  onClick={() => setPickedReversed(true)}
                >
                  ↺ Rovesciata
                </Chip>
              </div>
              <div role="radiogroup" aria-label="Carta" className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
                {CARDS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={picked === c.id}
                    aria-label={c.name}
                    title={c.name}
                    onClick={() => setPicked(picked === c.id ? null : c.id)}
                    className={`rounded-md p-0.5 ${picked === c.id ? 'ring-2 ring-violet-600 dark:ring-violet-400' : 'opacity-80 hover:opacity-100'} ${FOCUS_RING}`}
                  >
                    <img
                      src={cardImage(c.id)}
                      alt=""
                      width={320}
                      height={550}
                      loading="lazy"
                      className={`h-auto w-full rounded ${pickedReversed ? 'rotate-180' : ''}`}
                    />
                    <span
                      aria-hidden
                      className="mt-0.5 block text-center text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300"
                    >
                      {c.roman}
                    </span>
                  </button>
                ))}
              </div>
              {picked !== null ? (
                <div
                  aria-label="Significato della carta"
                  role="region"
                  className="flex flex-col items-center gap-3 rounded-lg bg-violet-50/60 p-3 text-sm sm:flex-row sm:items-start dark:bg-violet-950/40"
                >
                  <CardFace id={picked} reversed={pickedReversed} big />
                  <div className="min-w-0 space-y-1">
                    <CardMeaning id={picked} reversed={pickedReversed} />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Tocca una carta per leggerne il significato.
                </p>
              )}
            </div>
          )}
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={MAX_QUESTION_LENGTH}
            placeholder={mode === 'draw' && spread === 'yesno' ? 'La domanda (sì o no)…' : 'La domanda (facoltativa)…'}
            aria-label="Domanda"
            className={`w-full ${INPUT}`}
          />
          {mode === 'draw' && (
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-5 shrink-0"
                checked={forOther}
                onChange={(e) => setForOther(e.target.checked)}
              />
              Per un’altra persona, non salvare
            </label>
          )}
          {mode === 'draw' ? (
            <Button type="submit" className="w-full sm:w-auto">
              🔮 Pesca
            </Button>
          ) : (
            <Button type="submit" disabled={picked === null} className="w-full sm:w-auto">
              Salva nel diario
            </Button>
          )}
        </form>
      </Card>

      {current && (
        <section className="mb-8" aria-label="Lettura appena fatta">
          <div className="mb-2 flex items-center gap-2">
            <SectionTitle>{spreadById(current.spread).name}</SectionTitle>
            <Button variant="ghost" className="ml-auto" onClick={closeCurrent}>
              Chiudi
            </Button>
          </div>
          <Card>
            <ReadingView reading={current} saved={!unsaved} />
            {unsaved && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">Non salvata: chiudendo sparisce.</p>
                <Button variant="ghost" onClick={() => void keep(unsaved)}>
                  Salva nel diario
                </Button>
              </div>
            )}
          </Card>
        </section>
      )}

      <section className="mb-6">
        <SectionTitle>Diario</SectionTitle>
        {readings !== undefined && readings.length === 0 && (
          <EmptyState
            emoji="🔮"
            title="Nessuna lettura"
            hint="Le letture finiscono qui, con le tue note. Si sincronizzano solo tra i tuoi dispositivi."
          />
        )}
        {readings !== undefined && readings.length > 0 && past.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400">Per ora c’è solo la lettura qui sopra.</p>
        )}
        {past.length > 0 && (
          <Card className="!p-0">
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {past.map((r) => {
                const open = openId === r.id
                const names = r.cards.map((c, i) => `${CARDS[c]?.name ?? '?'}${r.reversed[i] ? ' ↺' : ''}`)
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : r.id)}
                      className={`flex min-h-14 w-full flex-col justify-center gap-0.5 rounded-xl px-4 py-2 text-left ${FOCUS_RING_INSET}`}
                    >
                      <span className="w-full truncate text-sm font-medium">{names.join(' · ')}</span>
                      <span className="w-full truncate text-xs text-slate-500 dark:text-slate-400">
                        {formatWhen(r.createdAt)} · {spreadById(r.spread).name}
                        {r.question && ` · ${r.question}`}
                      </span>
                    </button>
                    {open && (
                      <div className="space-y-3 px-4 pt-1 pb-3">
                        <ReadingView reading={r} />
                        <Button variant="danger" onClick={() => void remove(r)}>
                          Elimina
                        </Button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>
        )}
      </section>

      {frequent.length > 0 && (readings?.length ?? 0) >= 3 && (
        <CollapsibleSection
          title="Carte più uscite"
          summary={`${readings?.length} letture`}
          open={showFrequent}
          onToggle={() => setShowFrequent((v) => !v)}
          readOnly={false}
        >
          <ul className="flex flex-wrap gap-2 text-sm">
            {frequent.map((f) => (
              <li
                key={f.card}
                className="rounded-full bg-violet-50 px-3 py-1 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
              >
                {CARDS[f.card]?.name ?? '?'} × {f.count}
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}

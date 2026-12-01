import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type TarotReading } from '../../lib/db'
import {
  MAX_NOTES_LENGTH,
  MAX_QUESTION_LENGTH,
  addReading,
  deleteReading,
  restoreReading,
  sync,
  updateReadingNotes,
} from '../../lib/tarocchiSync'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Chip } from '../../components/Chip'
import { EmptyState } from '../../components/EmptyState'
import { INPUT, TEXTAREA } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { SectionTitle } from '../../components/SectionTitle'
import { Snackbar } from '../../components/Snackbar'
import { SyncCard } from '../../components/SyncCard'
import { CARDS, cardImage, yesNoAnswer } from './cards'
import { DEFAULT_SPREAD, SPREADS, cardFrequency, drawCards, spreadById, type SpreadId } from './spreads'

// Tarocchi (/tarocchi): the 22 Major Arcana. Pick a spread (one card by
// default), optionally write a question, draw. Every reading is saved to the
// diary (owner-only sync, tarocchiSync.ts) with room for notes. Meanings are
// written in cards.ts: no AI, works offline and signed out.

const ANSWER_STYLE: Record<string, string> = {
  sì: 'text-emerald-700 dark:text-emerald-300',
  no: 'text-rose-700 dark:text-rose-300',
  forse: 'text-amber-700 dark:text-amber-300',
}

function formatWhen(ms: number): string {
  return new Date(ms).toLocaleString('it-IT', {
    weekday: 'short',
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

function ReadingView({ reading }: { reading: TarotReading }) {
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
                <p className="text-base font-semibold">
                  {card.roman} · {card.name}
                  {reversed && <span className="ml-1 text-sm font-normal text-slate-500"> (rovesciata)</span>}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{card.keywords.join(' · ')}</p>
                <p className="text-slate-700 dark:text-slate-200">{reversed ? card.reversed : card.upright}</p>
              </div>
            </li>
          )
        })}
      </ol>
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
    </div>
  )
}

export function Tarocchi() {
  const readings = useLiveQuery(() => db.tarotReadings.orderBy('createdAt').reverse().toArray())
  const [spread, setSpread] = useState<SpreadId>(DEFAULT_SPREAD)
  const [question, setQuestion] = useState('')
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const { pending, trigger, confirmUndo } = useUndoSnackbar()

  const current = currentId ? readings?.find((r) => r.id === currentId) : undefined
  const past = (readings ?? []).filter((r) => r.id !== currentId)
  const frequent = cardFrequency(readings ?? []).slice(0, 5)

  async function draw(e: FormEvent) {
    e.preventDefault()
    const reading = await addReading(spread, question, drawCards(spreadById(spread)))
    setQuestion('')
    setCurrentId(reading.id)
  }

  async function remove(reading: TarotReading) {
    if (openId === reading.id) setOpenId(null)
    if (currentId === reading.id) setCurrentId(null)
    await deleteReading(reading.id)
    trigger(`Lettura eliminata · Annulla`, () => restoreReading(reading))
  }

  return (
    <div className="pb-24">
      <PageHeader
        emoji="🔮"
        title="Tarocchi"
        subtitle="Gli Arcani Maggiori: scegli la stesa, fai una domanda, pesca."
      />

      <SyncCard sync={sync} />

      <Card className="mb-6">
        <form onSubmit={(e) => void draw(e)} className="space-y-3">
          <div role="radiogroup" aria-label="Stesa" className="flex flex-wrap gap-2">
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
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={MAX_QUESTION_LENGTH}
            placeholder={spread === 'yesno' ? 'La domanda (sì o no)…' : 'La domanda (facoltativa)…'}
            aria-label="Domanda"
            className={`w-full ${INPUT}`}
          />
          <Button type="submit" className="w-full sm:w-auto">
            🔮 Pesca
          </Button>
        </form>
      </Card>

      {current && (
        <section className="mb-8" aria-label="Lettura appena fatta">
          <div className="mb-2 flex items-center gap-2">
            <SectionTitle>{spreadById(current.spread).name}</SectionTitle>
            <Button variant="ghost" className="ml-auto" onClick={() => setCurrentId(null)}>
              Chiudi
            </Button>
          </div>
          <Card>
            <ReadingView reading={current} />
          </Card>
        </section>
      )}

      {frequent.length > 0 && (readings?.length ?? 0) >= 3 && (
        <section className="mb-6">
          <SectionTitle>Carte più uscite · {readings?.length} letture</SectionTitle>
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
        </section>
      )}

      <section>
        <SectionTitle>Diario</SectionTitle>
        {readings !== undefined && readings.length === 0 && (
          <EmptyState
            emoji="🔮"
            title="Nessuna lettura"
            hint="Ogni lettura finisce qui, con le tue note. Solo tua: si sincronizza solo tra i tuoi dispositivi."
          />
        )}
        {readings !== undefined && readings.length > 0 && past.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400">Per ora c’è solo la lettura qui sopra.</p>
        )}
        <ul className="space-y-2">
          {past.map((r) => {
            const open = openId === r.id
            return (
              <li key={r.id}>
                <Card className="overflow-hidden p-0!">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : r.id)}
                    className={`block min-h-10 w-full rounded-xl px-4 py-3 text-left ${FOCUS_RING}`}
                  >
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {formatWhen(r.createdAt)} · {spreadById(r.spread).name}
                    </span>
                    <span className="block truncate text-sm font-medium">{r.question || 'Senza domanda'}</span>
                    <span className="block truncate text-xs text-slate-600 dark:text-slate-300">
                      {r.cards.map((c, i) => `${CARDS[c]?.name ?? '?'}${r.reversed[i] ? ' ↺' : ''}`).join(' · ')}
                    </span>
                  </button>
                  {open && (
                    <div className="space-y-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                      <ReadingView reading={r} />
                      <Button variant="danger" onClick={() => void remove(r)}>
                        ✕ Elimina
                      </Button>
                    </div>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      </section>

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}

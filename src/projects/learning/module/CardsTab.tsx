import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DeckDone } from '../ui/DeckDone'
import { FlipActions, FlipCard } from '../ui/FlipCard'
import { HtmlText } from '../engine/HtmlText'
import { deckOrder, nextInDeck, type CourseState } from '../engine/progress'
import { resetCards, setCardKnown, setCardsLater } from '../../../lib/learningSync'
import { useToday } from '../../../lib/useToday'
import type { CourseModule } from '../engine/types'

interface Props {
  courseId: string
  mod: CourseModule
  state: CourseState
}

export function CardsTab({ courseId, mod, state }: Props) {
  const today = useToday()
  const [position, setPosition] = useState(0)
  const [flipped, setFlipped] = useState(false)
  // Going through a finished deck again: every card once, in order, nothing deleted.
  const [replay, setReplay] = useState(false)
  const known = new Set(
    state.cards.filter((c) => c.courseId === courseId && c.moduleId === mod.id).map((c) => c.itemId),
  )
  const deck = deckOrder(mod.cards, replay ? new Set() : known)
  const start = (again: boolean) => {
    setReplay(again)
    setPosition(0)
    setFlipped(false)
  }

  if (deck.length === 0)
    return (
      <DeckDone
        text="Le conosci tutte"
        onReplay={() => start(true)}
        onReset={() => {
          void resetCards(courseId, mod.id)
          start(false)
        }}
      />
    )

  const pos = Math.min(position, deck.length - 1)
  const index = deck[pos] as number
  const card = mod.cards[index]
  if (!card) return null
  const next = () => {
    if (replay && pos === deck.length - 1) return start(false)
    setPosition(nextInDeck(pos, deck.length))
    setFlipped(false)
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
        {replay ? (
          `Carta ${pos + 1} di ${deck.length} · ripassi il mazzo, non si cancella nulla`
        ) : (
          <>
            Carta {pos + 1} di {deck.length} da imparare · da domani tornano in{' '}
            <Link to="/learning/ripasso" className="underline underline-offset-2">
              Ripasso
            </Link>
          </>
        )}
      </p>
      <FlipCard
        onFlip={() => setFlipped((f) => !f)}
        label={flipped ? 'Mostra la domanda' : 'Mostra la risposta'}
        tag={flipped ? 'Risposta' : 'Domanda'}
      >
        <span className={flipped ? 'text-base leading-relaxed' : 'text-xl leading-snug font-medium'}>
          <HtmlText html={flipped ? card.back : card.front} />
        </span>
      </FlipCard>
      <FlipActions
        flipped={flipped}
        hint="Rispondi a voce, poi tocca la carta."
        onKnown={() => {
          if (!known.has(card.id)) void setCardKnown(courseId, mod.id, card.id, true)
          // Outside a replay the known card leaves the deck, and the next one takes its place.
          if (replay) next()
          else setFlipped(false)
        }}
        onLater={() => {
          void setCardsLater(courseId, mod.id, [card.id], today)
          next()
        }}
      />
    </div>
  )
}

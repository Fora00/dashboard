import { EmptyState } from '../../components/EmptyState'
import { Fold, FOLD_CARD } from '../../components/Fold'
import { PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import { runSafe } from '../../lib/runSafe'
import { useToday } from '../../lib/useToday'
import { DilemmaView } from './DilemmaView'
import { HeadsCardView } from './HeadsCardView'
import { answerDilemma, decideCard, useHeads } from './store'
import { CARD_HEADS, HEAD_LABEL, HEADS_NAME } from './types'

const decide = runSafe(decideCard, 'Salvataggio non riuscito')
const choose = runSafe(answerDilemma, 'Salvataggio non riuscito')

/** Heads (/heads), a trial: today's round (4 cards + 1 dilemma, then it is over) and the 20 sample texts to judge. */
export function Heads() {
  const today = useToday()
  const data = useHeads(today)

  return (
    <div>
      <PageHeader emoji="🧠" title={HEADS_NAME} />
      <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
        In prova: 20 testi di esempio. Quello che scegli resta su questo dispositivo.
      </p>
      {data === 'error' && <EmptyState emoji="🧠" title="Non riesco ad aprire le schede" hint="Ricarica la pagina." />}
      {data && data !== 'error' && <Round data={data} today={today} />}
    </div>
  )
}

function Round({ data, today }: { data: Exclude<ReturnType<typeof useHeads>, 'error' | undefined>; today: string }) {
  const { content, round, states, answers } = data
  const cards = round.cards.flatMap((id) => content.cards.find((c) => c.id === id) ?? [])
  const dilemma = content.dilemmas.find((d) => d.id === round.dilemma)
  const done =
    cards.filter((c) => states.get(c.id)?.day === today).length +
    (dilemma && answers.some((a) => a.dilemmaId === dilemma.id && a.day === today) ? 1 : 0)
  const total = cards.length + (dilemma ? 1 : 0)
  const cardView = (c: (typeof cards)[number]) => (
    <HeadsCardView key={c.id} card={c} state={states.get(c.id)} onDecide={(keep) => void decide(c.id, keep, today)} />
  )
  const dilemmaView = (d: (typeof content.dilemmas)[number]) => (
    <DilemmaView
      key={d.id}
      dilemma={d}
      today={today}
      answers={answers.filter((a) => a.dilemmaId === d.id)}
      onChoose={(choiceId) => void choose(d.id, choiceId, today)}
    />
  )

  return (
    <>
      <section aria-label="Il giro di oggi">
        <h2 className="mb-2 flex items-baseline justify-between text-sm font-medium">
          Il giro di oggi
          {total > 0 && (
            <span className={MUTED} data-testid="heads-progress">
              {done} di {total}
            </span>
          )}
        </h2>
        {total === 0 && (
          <EmptyState emoji="🌿" title="Oggi niente di nuovo" hint="Le schede tenute tornano nel loro giorno." />
        )}
        <div className="space-y-4">
          {cards.map(cardView)}
          {dilemma && dilemmaView(dilemma)}
        </div>
        {total > 0 && done === total && (
          <p className="mt-4 text-center text-sm font-medium" role="status">
            🌿 Finito per oggi.
          </p>
        )}
      </section>

      <section className="mt-8" aria-label="Tutti i testi di prova">
        <h2 className="mb-2 text-sm font-medium">Tutti i testi di prova</h2>
        <div className={FOLD_CARD}>
          {CARD_HEADS.map((head) => {
            const own = content.cards.filter((c) => c.head === head)
            return (
              <Fold key={head} title={HEAD_LABEL[head]} summary={String(own.length)}>
                <div className="space-y-4">{own.map(cardView)}</div>
              </Fold>
            )
          })}
          <Fold title={HEAD_LABEL.dilemmas} summary={String(content.dilemmas.length)}>
            <div className="space-y-4">{content.dilemmas.map(dilemmaView)}</div>
          </Fold>
        </div>
      </section>
    </>
  )
}

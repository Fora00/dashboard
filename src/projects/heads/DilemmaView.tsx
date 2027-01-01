import { Chip } from '../../components/Chip'
import { MUTED } from '../../components/text'
import type { HeadsAnswer } from '../../lib/db'
import { dayLabel } from './dayLabel'
import { HEADS_BOX, Sources } from './HeadsCardView'
import { HEAD_LABEL, type Dilemma } from './types'

/** Scene and choices; what each choice brings is shown only after choosing, for all of them. */
export function DilemmaView({
  dilemma,
  answers,
  today,
  onChoose,
}: {
  dilemma: Dilemma
  /** This dilemma's answers, oldest first. */
  answers: HeadsAnswer[]
  today: string
  onChoose: (choiceId: string) => void
}) {
  const now = answers.find((a) => a.day === today)
  const before = answers.filter((a) => a.day < today).at(-1)
  const beforeLabel = before && dilemma.choices.find((c) => c.id === before.choiceId)?.label
  return (
    <article className={HEADS_BOX} data-testid="heads-dilemma">
      <p className={MUTED}>{HEAD_LABEL.dilemmas}</p>
      <div lang="en">
        <h3 className="mt-1 text-lg leading-snug font-semibold">{dilemma.title}</h3>
        {dilemma.scene.map((p) => (
          <p key={p} className="mt-2 text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
            {p}
          </p>
        ))}
        <p className="mt-3 font-medium">{dilemma.question}</p>
        <div className="mt-2 flex flex-col gap-2" role="group" aria-label={dilemma.question}>
          {dilemma.choices.map((c) => (
            <Chip
              key={c.id}
              shape="row"
              className="py-2 [&>span]:whitespace-normal"
              active={now?.choiceId === c.id}
              onClick={() => onChoose(c.id)}
            >
              {c.label}
            </Chip>
          ))}
        </div>
      </div>
      {now ? (
        <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-700">
          {beforeLabel && (
            <p className="mb-3 text-sm">
              {dayLabel(before.day)} avevi scelto: <span lang="en">“{beforeLabel}”</span>
            </p>
          )}
          <p className={MUTED}>Non c’è una risposta giusta: ecco cosa porta ogni scelta.</p>
          <div lang="en">
            {dilemma.choices.map((c) => (
              <section key={c.id} className="mt-3 text-sm leading-relaxed" aria-label={c.label}>
                <h4 className="font-semibold">
                  {c.id === now.choiceId ? '✓ ' : ''}
                  {c.label}
                </h4>
                <p className="mt-1">{c.tradeOffs}</p>
                <p className="mt-1">
                  <span className="font-medium">And then? </span>
                  {c.secondOrder}
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  <span className="font-medium">🧭 </span>
                  {c.model}
                </p>
              </section>
            ))}
            <Sources sources={dilemma.sources} />
          </div>
        </div>
      ) : (
        <p className={`mt-3 ${MUTED}`}>Scegli: poi vedi cosa porta ognuna.</p>
      )}
    </article>
  )
}

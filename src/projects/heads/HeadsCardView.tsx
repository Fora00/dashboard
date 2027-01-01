import { Chip } from '../../components/Chip'
import { MUTED } from '../../components/text'
import type { HeadsCardState } from '../../lib/db'
import { HEAD_LABEL, type HeadsCard, type Source } from './types'

export const HEADS_BOX = 'rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-800/50'

export function Sources({ sources }: { sources: Source[] }) {
  return (
    <ul className="mt-2">
      {sources.map((s) => (
        <li key={s.url}>
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex min-h-10 items-center underline decoration-dotted ${MUTED}`}
          >
            {s.title}
          </a>
        </li>
      ))}
    </ul>
  )
}

const yearText = (year: number) => (year < 0 ? `c. ${-year} BC` : String(year))

/** One card. The text is English (lang), the buttons Italian like the rest of the app. */
export function HeadsCardView({
  card,
  state,
  onDecide,
}: {
  card: HeadsCard
  state: HeadsCardState | undefined
  onDecide: (keep: boolean) => void
}) {
  return (
    <article className={HEADS_BOX} data-testid="heads-card">
      <p className={MUTED}>
        {HEAD_LABEL[card.head]}
        {card.year !== undefined && ` · ${yearText(card.year)}`}
      </p>
      <div lang="en">
        <h3 className="mt-1 text-lg leading-snug font-semibold">{card.headline}</h3>
        {card.body.map((p) => (
          <p key={p} className="mt-2 text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
            {p}
          </p>
        ))}
        <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800">
          <span className="font-semibold">Try this today. </span>
          {card.tryToday}
        </p>
        <Sources sources={card.sources} />
      </div>
      <div className="mt-2 flex gap-2" role="group" aria-label={`Cosa fai di «${card.headline}»`}>
        <Chip active={state?.state === 'kept'} onClick={() => onDecide(true)}>
          Tieni
        </Chip>
        <Chip active={state?.state === 'skipped'} onClick={() => onDecide(false)}>
          Salta
        </Chip>
      </div>
    </article>
  )
}

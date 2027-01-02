import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FOCUS_RING_INSET } from '../../components/focus'
import { MUTED } from '../../components/text'
import { dayKey } from '../../lib/dates'
import type { BoardPlay } from '../../lib/db'
import { gamePath, personPath } from './games'
import { byGame, byPerson, byPractice, byWeekday, ENOUGH, forgotten, slowStart, type Versus } from './stats'
import { countText, dayText } from './text'
import { VersusList } from './VersusList'

const EDGE = 5
const percent = (x: number) => `${Math.round(100 * x)}%`

function VersusCard(props: {
  title: string
  rows: readonly Versus[]
  link?: (name: string) => string
  children: ReactNode
}) {
  const { title, rows, link, children } = props
  if (rows.length === 0) return null
  return (
    <Card>
      <h2 className="font-semibold">{title}</h2>
      <p className={`mt-1 ${MUTED}`}>{children}</p>
      <VersusList rows={rows} {...(link && { link })} />
    </Card>
  )
}

/** What goes with what, over the whole history. */
export function Curiosities({ plays }: { plays: readonly BoardPlay[] }) {
  const [today] = useState(() => dayKey(new Date()))
  const games = byGame(plays)
  const slow = slowStart(plays)
  const old = forgotten(plays, today).slice(0, 2 * EDGE)
  return (
    <div className="space-y-4">
      <p className="text-sm">
        Le vittorie contano solo i giochi competitivi in compagnia, confrontate con quelle attese a caso: una su due in
        due, una su quattro in quattro. Il numero a destra è quante ne hai vinte in più o in meno.
      </p>
      {slow && slow.first > 0 && (
        <Card>
          <h2 className="font-semibold">Quanto tempo mettere in conto</h2>
          <p className="mt-1 text-sm">
            La prima partita a un gioco dura di solito il {percent(slow.first)} in più del normale
            {slow.second > 0 && `, la seconda il ${percent(slow.second)}`}.
          </p>
        </Card>
      )}
      <VersusCard title="L’esperienza conta?" rows={byPractice(plays)}>
        Che partita era, per quel gioco. Contano come pratica anche quelle da solo.
      </VersusCard>
      <VersusCard title="Con chi vinci di più" rows={byPerson(plays)} link={personPath}>
        Quando questa persona è al tavolo, con almeno {ENOUGH} partite.
      </VersusCard>
      <VersusCard title="I giochi dove rendi di più" rows={games.slice(0, EDGE)}>
        Con almeno {ENOUGH} partite.
      </VersusCard>
      <VersusCard title="I giochi dove rendi di meno" rows={games.slice(EDGE).slice(-EDGE).reverse()}>
        Stesso conto, dal fondo.
      </VersusCard>
      <VersusCard title="Il giorno fortunato" rows={byWeekday(plays)}>
        Dopo mezzanotte vale ancora la sera prima.
      </VersusCard>
      {old.length > 0 && (
        <Card className="overflow-hidden p-0!">
          <h2 className="px-4 pt-4 font-semibold">Da rispolverare</h2>
          <p className={`mt-1 px-4 ${MUTED}`}>Giocati almeno 10 volte, ma non nell’ultimo anno.</p>
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {old.map((g) => (
              <li key={g.game}>
                <Link to={gamePath(g.game)} className={`block min-h-11 px-4 py-2 text-sm ${FOCUS_RING_INSET}`}>
                  {g.name}
                  <span className={`block ${MUTED}`}>
                    {countText(g.plays)}, l’ultima il {dayText(g.last)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

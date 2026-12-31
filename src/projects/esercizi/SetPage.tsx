import { Link, useParams } from 'react-router-dom'
import { Button } from '../../components/Button'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import { exerciseById } from './exercises'
import { Figure } from './Figure'
import { useGear } from './gear'
import { setById, type SetItem } from './sets'
import { useVotes } from './votes'
import { setRunItem, stepsOf, stepsSeconds } from './workout/run'
import { useStartRun } from './workout/useWorkout'

function Items({ setId, items }: { setId: string; items: readonly Pick<SetItem, 'id' | 'dose'>[] }) {
  const [votes] = useVotes()
  return (
    <ol className="grid gap-3">
      {items.map((item, i) => {
        const e = exerciseById(item.id)
        if (!e) return null
        const last = e.positions[e.positions.length - 1]
        return (
          <li key={item.id}>
            <Link
              to={`/esercizi/${e.id}?set=${setId}`}
              className={`flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800 ${FOCUS_RING}`}
            >
              <span className="w-28 shrink-0" aria-hidden="true">
                {last && <Figure position={last} name={e.name} />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">
                  {i + 1}. {e.name}
                </span>
                <span className="block text-sm">{item.dose}</span>
                {votes[e.id] === 'down' && <span className={`${MUTED} block`}>👎 Scartato: con il timer non c’è.</span>}
              </span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}

/** One set: the exercises in order, with drawing and dose. */
export function SetPage() {
  const { id } = useParams()
  const set = setById(id)
  const [gear] = useGear()
  const [votes] = useVotes()
  const start = useStartRun()
  const back = { to: '/esercizi/set', label: 'Set consigliati' }
  if (!set) {
    return (
      <div>
        <PageHeader emoji="🤸" title="Set non trovato" back={back} />
        <p className="text-sm">Questo set non c’è.</p>
      </div>
    )
  }
  const items = set.items.filter((i) => votes[i.id] !== 'down').flatMap((i) => setRunItem(i, gear) ?? [])
  // The stated time, or the longer one the sides of the held exercises really take.
  const minutes = Math.ceil(stepsSeconds(stepsOf(items)) / 60)
  const guided = items.length < set.items.length ? minutes : Math.max(set.minutes, minutes)
  return (
    <div>
      <PageHeader emoji="🤸" title={set.name} subtitle={set.summary} back={back} />
      <p className={`${MUTED} mb-3`}>
        Circa {set.minutes} minuti, contando le pause e il tempo per cambiare posizione. In casa: al massimo una sedia,
        il muro, il divano o dei libri.
      </p>
      {items.length > 0 && (
        <Button
          className="mb-4 min-h-12 w-full text-base"
          onClick={() => void start({ title: set.name, workout: null, setId: set.id, minutes: guided, items })}
        >
          ▶ Comincia con il timer: {guided} minuti
        </Button>
      )}
      {set.note && <p className="mb-3 text-sm">{set.note}</p>}
      <Items setId={set.id} items={set.items} />
      {set.extras && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">In più, con l’elastico, se ce l’hai</h2>
          <p className={`${MUTED} mb-2`}>Facoltativo, non contato nei minuti.</p>
          <Items setId={set.id} items={set.extras} />
        </section>
      )}
      <p className={`${MUTED} mt-6`}>
        Leggi “Quando fermarsi” di ogni esercizio. Indicazioni generali: non sostituiscono un istruttore o un
        fisioterapista.
      </p>
    </div>
  )
}

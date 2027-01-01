import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FOCUS_RING_INSET } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { ProjectIcon } from '../../components/ProjectIcon'
import { projects } from '../../lib/projects'
import { tally } from '../spirit-island/history'
import { usePlays } from '../spirit-island/store'

const spirit = projects.find((p) => p.id === 'spirit-island')!

/** Board games (/giochi): one section per game. */
export function Giochi() {
  const plays = usePlays()
  const t = tally(plays ?? [])
  return (
    <div>
      <PageHeader emoji="🎲" title="Giochi da tavolo" />
      <Card className="overflow-hidden p-0!">
        <Link to={spirit.path} className={`flex min-h-16 items-center gap-3 px-4 py-2 ${FOCUS_RING_INSET}`}>
          <ProjectIcon project={spirit} />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{spirit.name}</span>
            <span className="block text-sm text-slate-500 dark:text-slate-400">
              {t.plays > 0 ? `${t.plays} partite, ${t.won} vinte` : 'Punteggio e storico delle partite'}
            </span>
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      </Card>
    </div>
  )
}

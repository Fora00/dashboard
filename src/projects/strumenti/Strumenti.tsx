import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { formatBytes } from '../../lib/format'
import { projectLinks } from '../../lib/projectLinks'
import { shareOrCopy } from '../../lib/share'
import { projects, type ProjectMeta } from '../../lib/projects'
import { runSafe } from '../../lib/runSafe'
import { ICON_BUTTON } from '../../components/Button'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { ProjectIcon } from '../../components/ProjectIcon'
import { FOCUS_RING_INSET } from '../../components/focus'

// Picker for the small self-contained tools (registry entries with `tool: true`).
// Each works offline and signed out, so the share button hands out its first
// link without an invite: the solo app when there is one, else the page in the
// dashboard (the choice is on /sharing). Dexie only, no network.
const tools = projects.filter((p) => p.tool && p.status === 'live')

function useToolStat(id: string): string | null {
  const fileStats = useLiveQuery(async () => {
    if (id !== 'local-transfer') return null
    const files = await db.files.toArray()
    return { count: files.length, bytes: files.reduce((sum, f) => sum + f.size, 0) }
  }, [id])
  if (!fileStats) return null
  return fileStats.count === 0 ? 'Nessun file' : `${fileStats.count} file · ${formatBytes(fileStats.bytes)}`
}

function ToolRow({ tool }: { tool: ProjectMeta }) {
  const stat = useToolStat(tool.id)
  const [notice, setNotice] = useState<string | null>(null)

  async function share() {
    const url = projectLinks(tool).find((l) => l.url)?.url
    if (!url) return
    const outcome = await shareOrCopy(`${tool.emoji} ${tool.name}: ${url}`)
    if (outcome === 'copied') setNotice('Link copiato')
    else if (outcome === 'shared') setNotice('Condiviso')
    else setNotice(null)
  }

  return (
    <li className="flex items-center gap-1 pr-2">
      <Link to={tool.path} className={`flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-2 ${FOCUS_RING_INSET}`}>
        <ProjectIcon project={tool} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate font-medium">{tool.name}</span>
            {stat && <span className="shrink-0 text-xs font-medium text-(--accent-border)">{stat}</span>}
          </span>
          <span className="block truncate text-sm text-slate-500 dark:text-slate-400">{tool.description}</span>
        </span>
      </Link>
      <span role="status" className="text-xs text-slate-500 dark:text-slate-400">
        {notice}
      </span>
      <button
        type="button"
        onClick={() => void runSafe(share)()}
        aria-label={`Condividi il link di ${tool.name}`}
        title="Condividi link"
        className={ICON_BUTTON}
      >
        🔗
      </button>
    </li>
  )
}

export function Strumenti() {
  return (
    <div>
      <PageHeader emoji="🧰" title="Strumenti" />
      <Card className="overflow-hidden p-0!">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {tools.map((t) => (
            <ToolRow key={t.id} tool={t} />
          ))}
        </ul>
      </Card>
    </div>
  )
}

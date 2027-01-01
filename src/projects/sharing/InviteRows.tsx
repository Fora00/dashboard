import { useState } from 'react'
import { Button } from '../../components/Button'
import { ProjectIcon } from '../../components/ProjectIcon'
import { FOCUS_RING_INSET } from '../../components/focus'
import type { ProjectMeta } from '../../lib/projects'

function Label({ project, notice }: { project: ProjectMeta; notice: string | null }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3 text-sm">
      <ProjectIcon project={project} size="sm" />
      <span className="min-w-0 truncate">{project.name}</span>
      {notice && <span className="shrink-0 text-xs text-emerald-600 dark:text-emerald-400">{notice}</span>}
    </span>
  )
}

interface ProjectInviteRowProps {
  project: ProjectMeta
  notice: string | null
  busy: boolean
  onReset: () => void
  onInvite: () => void
}

// Invita on the row; a tap on the name opens Reimposta (UR1).
export function ProjectInviteRow({ project: p, notice, busy, onReset, onInvite }: ProjectInviteRowProps) {
  const [open, setOpen] = useState(false)
  return (
    <li>
      <div className="flex items-center gap-2 px-4 py-1">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left ${FOCUS_RING_INSET}`}
        >
          <Label project={p} notice={notice} />
          <span aria-hidden="true" className="shrink-0 text-slate-500 dark:text-slate-400">
            {open ? '▾' : '▸'}
          </span>
        </button>
        <Button variant="ghost" disabled={busy} onClick={onInvite} aria-label={`Invita a ${p.name}: condividi il link`}>
          🔗 Invita
        </Button>
      </div>
      {open && (
        <div className="px-4 pb-3">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={onReset}
            aria-label={`Reimposta il link d’invito di ${p.name}`}
          >
            ♻️ Reimposta il link
          </Button>
        </div>
      )}
    </li>
  )
}

export function PublicLinkRow({
  project: p,
  notice,
  onShare,
}: {
  project: ProjectMeta
  notice: string | null
  onShare: () => void
}) {
  return (
    <li className="flex items-center gap-2 px-4 py-1">
      <Label project={p} notice={notice} />
      <Button variant="ghost" onClick={onShare} aria-label={`Condividi il link di ${p.name}`}>
        🔗 Link
      </Button>
    </li>
  )
}

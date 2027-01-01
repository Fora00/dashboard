import { Button } from '../../components/Button'
import { Fold } from '../../components/Fold'
import { projectLinks, type ProjectLink } from '../../lib/projectLinks'
import type { ProjectMeta } from '../../lib/projects'

const SHORT: Record<ProjectLink['kind'], string> = { solo: 'solo', dashboard: 'dashboard', invite: 'invito' }

interface Props {
  project: ProjectMeta
  /** Feedback after a share, for one of this project's links. */
  notice: { id: string; text: string } | null
  busy: boolean
  onShare: (link: ProjectLink) => void
  onResetInvite: () => void
}

/** The id a link's feedback is shown under. */
export const linkNoticeId = (projectId: string, kind: ProjectLink['kind']) => `${projectId}:${kind}`

/** One project or tool: a tap opens the kinds of link it has (lib/projectLinks.ts), each with what the person will see. */
export function ProjectLinks({ project: p, notice, busy, onShare, onResetInvite }: Props) {
  const links = projectLinks(p)
  return (
    <Fold title={`${p.emoji} ${p.name}`} summary={links.map((l) => SHORT[l.kind]).join(' · ')}>
      <ul className="space-y-4">
        {links.map((l) => (
          <li key={l.kind}>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{l.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{l.sees}</p>
              </div>
              <Button
                variant="ghost"
                className="shrink-0"
                disabled={busy}
                onClick={() => onShare(l)}
                aria-label={`Condividi ${p.name}: ${l.label}`}
              >
                🔗 Condividi
              </Button>
            </div>
            <p role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
              {notice?.id === linkNoticeId(p.id, l.kind) && notice.text}
            </p>
            {l.kind === 'invite' && (
              <Button
                variant="ghost"
                className="mt-2"
                disabled={busy}
                onClick={onResetInvite}
                aria-label={`Reimposta il link d’invito di ${p.name}`}
              >
                ♻️ Reimposta il link
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Fold>
  )
}

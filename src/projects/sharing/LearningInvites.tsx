import { useState } from 'react'
import { Button } from '../../components/Button'
import { ProjectIcon } from '../../components/ProjectIcon'
import type { ProjectMeta } from '../../lib/projects'
import { grantLabel } from '../learning/engine/access'
import { CoursePicker } from './CoursePicker'
import { listBox, type LearningInvite } from './shared'

// Learning invite links (learning_invites): several live links, each bound to the courses picked when it was
// made. Opening one grants exactly those courses (re-joining with another link adds its courses). Each link can
// be shared again, reset (the old URL dies) or deleted; guests who already joined keep their courses.

interface Props {
  project: ProjectMeta
  invites: LearningInvite[]
  busy: boolean
  notice: { id: string; text: string } | null
  onCreate: (courses: string[]) => Promise<boolean>
  onShare: (invite: LearningInvite) => void
  onReset: (invite: LearningInvite) => void
  onDelete: (invite: LearningInvite) => void
}

export function LearningInvites({ project: p, invites, busy, notice, onCreate, onShare, onReset, onDelete }: Props) {
  const [picking, setPicking] = useState(false)
  const [selected, setSelected] = useState<string[]>([])

  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm">
          <ProjectIcon project={p} size="sm" /> {p.name}
          <span className="ml-2 text-xs text-slate-500">per course</span>
          {notice?.id === 'learning:new' && (
            <span className="ml-2 text-xs text-emerald-600 dark:text-emerald-400">{notice.text}</span>
          )}
        </span>
        {!picking && (
          <Button variant="ghost" disabled={busy} onClick={() => setPicking(true)}>
            ＋ New link
          </Button>
        )}
      </div>

      {picking && (
        <div className="mt-3 space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-xs text-slate-500">Pick the courses this link grants.</p>
          <CoursePicker selected={selected} disabled={busy} onChange={setSelected} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setPicking(false)
                setSelected([])
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={busy || selected.length === 0}
              onClick={() =>
                void onCreate(selected).then((ok) => {
                  if (!ok) return
                  setPicking(false)
                  setSelected([])
                })
              }
            >
              🔗 Create and share
            </Button>
          </div>
        </div>
      )}

      {invites.length > 0 && (
        <ul className={`mt-3 ${listBox}`} aria-label="Learning links">
          {invites.map((inv) => (
            <li key={inv.id} className="flex items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1 text-sm">
                <span className="line-clamp-2">{grantLabel(inv.courses)}</span>
                {notice?.id === inv.id && (
                  <span className="block text-xs text-emerald-600 dark:text-emerald-400">{notice.text}</span>
                )}
              </span>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => onReset(inv)}
                aria-label={`Reset the Learning link for ${grantLabel(inv.courses)}`}
              >
                ♻️
              </Button>
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => onDelete(inv)}
                aria-label={`Delete the Learning link for ${grantLabel(inv.courses)}`}
              >
                🗑
              </Button>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => onShare(inv)}
                aria-label={`Share the Learning link for ${grantLabel(inv.courses)}`}
              >
                🔗
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

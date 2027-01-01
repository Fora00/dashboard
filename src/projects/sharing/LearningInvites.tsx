import { useState } from 'react'
import { Button } from '../../components/Button'
import { FOCUS_RING_INSET } from '../../components/focus'
import { grantLabel } from '../learning/engine/access'
import { CoursePicker } from './CoursePicker'
import type { LearningInvite } from './shared'

// Learning invite links (learning_invites): several live links, each bound to the courses picked when it was
// made. Opening one grants exactly those courses (re-joining with another link adds its courses). Each link can
// be shared again, reset (the old URL dies) or deleted; guests who already joined keep their courses. Reimposta
// and Elimina are behind a tap on the link's row (UR1).

interface Props {
  invites: LearningInvite[]
  busy: boolean
  notice: { id: string; text: string } | null
  onCreate: (courses: string[]) => Promise<boolean>
  onShare: (invite: LearningInvite) => void
  onReset: (invite: LearningInvite) => void
  onDelete: (invite: LearningInvite) => void
}

export function LearningInvites({ invites, busy, notice, onCreate, onShare, onReset, onDelete }: Props) {
  const [picking, setPicking] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Ogni link dà i corsi scelti quando lo crei. Rimuovere un ospite di Learning li reimposta tutti.
      </p>
      {!picking && (
        <Button variant="ghost" disabled={busy} onClick={() => setPicking(true)}>
          ＋ Nuovo link
        </Button>
      )}
      {notice?.id === 'learning:new' && (
        <span className="ml-2 text-xs text-emerald-600 dark:text-emerald-400">{notice.text}</span>
      )}

      {picking && (
        <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-xs text-slate-500 dark:text-slate-400">Scegli i corsi che questo link dà.</p>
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
              Annulla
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
              🔗 Crea e condividi
            </Button>
          </div>
        </div>
      )}

      {invites.length > 0 && (
        <ul
          className="-mx-4 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800"
          aria-label="Link di Learning"
        >
          {invites.map((inv) => {
            const open = openId === inv.id
            const label = grantLabel(inv.courses)
            return (
              <li key={inv.id}>
                <div className="flex items-center gap-2 px-4 py-1">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : inv.id)}
                    className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm ${FOCUS_RING_INSET}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2">{label}</span>
                      {notice?.id === inv.id && (
                        <span className="block text-xs text-emerald-600 dark:text-emerald-400">{notice.text}</span>
                      )}
                    </span>
                    <span aria-hidden="true" className="shrink-0 text-slate-500 dark:text-slate-400">
                      {open ? '▾' : '▸'}
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => onShare(inv)}
                    aria-label={`Condividi il link di Learning per ${label}`}
                  >
                    🔗
                  </Button>
                </div>
                {open && (
                  <div className="flex flex-wrap gap-2 px-4 pb-3">
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => onReset(inv)}
                      aria-label={`Reimposta il link di Learning per ${label}`}
                    >
                      ♻️ Reimposta
                    </Button>
                    <Button
                      variant="danger"
                      disabled={busy}
                      onClick={() => onDelete(inv)}
                      aria-label={`Elimina il link di Learning per ${label}`}
                    >
                      🗑 Elimina
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

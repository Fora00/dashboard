import { useState } from 'react'
import { Button } from '../../components/Button'
import { Chip } from '../../components/Chip'
import { Fold } from '../../components/Fold'
import { ProjectIcon } from '../../components/ProjectIcon'
import { soloUrl } from '../../lib/projectLinks'
import { projects } from '../../lib/projects'
import { isSolo, type SoloId } from '../../lib/soloProject'

const soloProjects = projects.flatMap((p) => (isSolo(p.id) ? [{ ...p, id: p.id }] : []))

interface Props {
  notice: string | null
  onShare: (text: string) => void
}

/** Tick the projects, share one link that holds just those (app/only/?p=). One ticked = its own solo link. */
export function SoloPicker({ notice, onShare }: Props) {
  const [picked, setPicked] = useState<readonly SoloId[]>([])
  const [first, ...rest] = soloProjects.filter((p) => picked.includes(p.id))

  const share = () => {
    if (!first) return
    const names = [first, ...rest].map((p) => `${p.emoji} ${p.name}`).join(', ')
    onShare(`${names}: ${soloUrl([first.id, ...rest.map((p) => p.id)])}`)
  }

  return (
    <Fold title="☑️ Più progetti in un link" summary="solo">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Progetti nel link">
        {soloProjects.map((p) => {
          const on = picked.includes(p.id)
          return (
            <Chip
              key={p.id}
              active={on}
              className="inline-flex items-center gap-1.5"
              onClick={() => setPicked((s) => (on ? s.filter((id) => id !== p.id) : [...s, p.id]))}
            >
              <ProjectIcon project={p} size="sm" /> {p.name}
            </Chip>
          )
        })}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <p className="min-w-0 flex-1 text-xs text-slate-500 dark:text-slate-400">
          Vede la lista di quelli scelti, senza account: i suoi dati restano sul suo dispositivo. Sono progetti
          pubblici: cambiando l’indirizzo si aprono anche gli altri.
        </p>
        <Button
          variant="ghost"
          className="shrink-0"
          disabled={!first}
          onClick={share}
          aria-label="Condividi i progetti scelti"
        >
          🔗 Condividi
        </Button>
      </div>
      <p role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
        {notice}
      </p>
    </Fold>
  )
}

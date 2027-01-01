import type { SpiritPlay } from '../../lib/db'
import { ADVERSARIES } from './score'

/** "Svezia 4 (difficoltà 6)" */
export function adversaryText(p: SpiritPlay): string {
  const a = ADVERSARIES.find((x) => x.id === p.adversary)
  if (!a) return 'Avversario non segnato'
  return `${a.name} ${p.level ?? ''} (difficoltà ${p.difficulty ?? '?'}${p.thematic ? ', mappa tematica' : ''})`
}

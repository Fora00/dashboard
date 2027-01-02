import type { BoardPlay } from '../../lib/db'
import { reachable } from '../../lib/soloPage'
import { projects, type ProjectMeta } from '../../lib/projects'
import { SPIRIT_ISLAND } from '../spirit-island/reader'

/** The games with a section of their own, which reads the history in its own way: key in the history -> project. */
const SECTIONS: Record<string, string> = { [SPIRIT_ISLAND]: 'spirit-island' }

export interface GameRow {
  game: string
  name: string
  plays: number
  /** Day of the latest game, YYYY-MM-DD; '' = never played. */
  last: string
  path: string
  section?: ProjectMeta
}

/** None where its project cannot be opened (a solo app without it): the title is then like any other. */
const sectionOf = (game: string) => projects.find((p) => p.id === SECTIONS[game] && reachable(p.id))

/** Its section, else its plain page. */
export const gamePath = (game: string) => sectionOf(game)?.path ?? `/giochi?gioco=${encodeURIComponent(game)}`

export const personPath = (name: string) => `/giochi?persona=${encodeURIComponent(name)}`

/** One row per game, most played first; the games with a section are there even without plays. Takes the plays newest
 *  first. No wins here: who won a solo game (a second hand or the automa) only the game's own reader can tell. */
export function gameRows(plays: readonly BoardPlay[]): GameRow[] {
  const rows = new Map<string, GameRow>()
  for (const game of Object.keys(SECTIONS)) {
    const section = sectionOf(game)
    if (section) rows.set(game, { game, name: section.name, plays: 0, last: '', path: section.path, section })
  }
  for (const p of plays) {
    const row = rows.get(p.game)
    if (!row)
      rows.set(p.game, { game: p.game, name: p.name, plays: 1, last: p.at.slice(0, 10), path: gamePath(p.game) })
    else {
      row.plays++
      row.last ||= p.at.slice(0, 10)
    }
  }
  return [...rows.values()].sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))
}

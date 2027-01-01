import type { SpiritPlay } from '../../lib/db'
import { ADVERSARIES, MAP_DIFFICULTY } from './score'
import { spiritName } from './spiritNames'

// Reads the Spirit Island games out of a BG Stats export (the whole JSON file, all games). Pure.

const BGG_ID = 162886

export const ME = 'Io'

interface Named {
  id: number
  name: string
}
interface BgScore {
  playerRefId: number
  score?: string
  winner?: boolean
  role?: string
  teamRole?: string
}
interface BgPlay {
  uuid: string
  gameRefId: number
  locationRefId?: number
  ignored?: boolean
  playDate: string
  durationMin?: number
  board?: string | null
  comments?: string | null
  playerScores: BgScore[]
}
interface BgExport {
  games: (Named & { bggId?: number })[]
  players: Named[]
  locations?: Named[]
  plays: BgPlay[]
  userInfo?: { meRefId?: number; bggUsername?: string }
}

/** The adversaries as typed over the years: the variant ("Prussia 3 (6)"), or a comment ("Lvl 7 F3", "Eng 2 lvl 4"). */
const TYPED: readonly [word: string, id: string][] = [
  ['hasburg mining', 'mining'],
  ['habsburg mining', 'mining'],
  ['hasburg monarchy', 'habsburg'],
  ['habsburg monarchy', 'habsburg'],
  ['hasburg', 'habsburg'],
  ['habsburg', 'habsburg'],
  ['prussia', 'prussia'],
  ['prissia', 'prussia'],
  ['england', 'england'],
  ['eng', 'england'],
  ['sweden', 'sweden'],
  ['swden', 'sweden'],
  ['svezia', 'sweden'],
  ['france', 'france'],
  ['fr', 'france'],
  ['russia', 'russia'],
  ['scotland', 'scotland'],
  ['p', 'prussia'],
  ['i', 'england'],
  ['f', 'france'],
  ['s', 'sweden'],
]
// The adversary, its level (B = 0), and a T for the thematic map: "3T".
const LINE = new RegExp(`(?<![a-z])(${TYPED.map(([w]) => w).join('|')})\\s*(?:lvl?\\s*)?([b0-6])(t?)(?![a-z0-9])`)

export function readAdversary(text: string): { adversary: string; level: number; thematic: boolean } | null {
  const m = LINE.exec(text.toLowerCase())
  const adversary = TYPED.find(([w]) => w === m?.[1])?.[1]
  if (!m || !adversary) return null
  return { adversary, level: m[2] === 'b' ? 0 : Number(m[2]), thematic: m[3] === 't' }
}

/** The place of the solo games: where the account's player is most often alone at the table. Every game there is the
 *  owner's alone, also when each spirit was logged as a player of its own. */
function soloPlace(plays: readonly BgPlay[], account: number | undefined): number | undefined {
  const count = new Map<number, number>()
  for (const { playerScores: s, locationRefId: place } of plays)
    if (place !== undefined && s.length === 1 && s[0]?.playerRefId === account)
      count.set(place, (count.get(place) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
}

function readPlay(p: BgPlay, player: (id: number) => string, place: string, solo: boolean): SpiritPlay {
  const board = (p.board ?? '').trim()
  const comment = (p.comments ?? '').trim()
  const found = readAdversary(board) ?? readAdversary(comment)
  const base = ADVERSARIES.find((a) => a.id === found?.adversary)?.levels[found?.level ?? 0]
  const seats = p.playerScores.map((s) => ({
    player: player(s.playerRefId),
    spirits: (s.teamRole || s.role || '')
      .split(/[/／]/)
      .filter((x) => x.trim() !== '')
      .map(spiritName),
  }))
  const points = (p.playerScores[0]?.score ?? '').trim()
  return {
    id: p.uuid,
    at: p.playDate.slice(0, 16),
    won: p.playerScores.some((s) => s.winner === true),
    adversary: found?.adversary ?? '',
    level: found?.level ?? null,
    difficulty: base === undefined ? null : base + (found?.thematic ? MAP_DIFFICULTY['thematic-tokens'] : 0),
    thematic: found?.thematic ?? false,
    score: /^-?\d+$/.test(points) ? Number(points) : null,
    minutes: p.durationMin || null,
    seats: solo ? [{ player: ME, spirits: seats.flatMap((s) => s.spirits) }] : seats,
    place,
    note: [board, comment].filter(Boolean).join(' · '),
  }
}

/** Throws a readable message when the file is not a BG Stats export with Spirit Island games. */
export function parseBgStats(text: string): SpiritPlay[] {
  let data: Partial<BgExport> | null
  try {
    data = JSON.parse(text) as Partial<BgExport> | null
  } catch {
    throw new Error('Il file non si legge: serve l’export JSON di BG Stats.')
  }
  const { games, players, plays, locations = [], userInfo } = data ?? {}
  if (!Array.isArray(games) || !Array.isArray(players) || !Array.isArray(plays))
    throw new Error('Questo file non è un export di BG Stats.')
  const ids = new Set(games.filter((g) => g.bggId === BGG_ID).map((g) => g.id))
  // Solo games are often logged under a second player, named like the BoardGameGeek account.
  const username = userInfo?.bggUsername?.toLowerCase()
  const account = players.find((p) => p.name.toLowerCase() === username)?.id
  const alone = soloPlace(plays, account)
  const names = new Map(players.map((p) => [p.id, p.id === userInfo?.meRefId || p.id === account ? ME : p.name]))
  const places = new Map(locations.map((l) => [l.id, l.name]))
  const found = plays
    .filter((p) => ids.has(p.gameRefId) && !p.ignored)
    .map((p) =>
      readPlay(
        p,
        (id) => names.get(id) ?? '?',
        places.get(p.locationRefId ?? -1) ?? '',
        alone !== undefined && p.locationRefId === alone,
      ),
    )
  if (found.length === 0) throw new Error('Nel file non ci sono partite di Spirit Island.')
  return found
}

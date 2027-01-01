import type { BoardPlay } from '../../lib/db'

// Reads every game out of a BG Stats export (the whole JSON file) as it is written there. What a role, a score or a
// comment means is each game's own business: see the reader in its folder (spirit-island/reader.ts). Pure.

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
  games: (Named & { bggId?: number; cooperative?: boolean })[]
  players: Named[]
  locations?: Named[]
  plays: BgPlay[]
  userInfo?: { meRefId?: number; bggUsername?: string }
}

/** The place of the solo games: where the account's player is most often alone at the table. Every game there is the
 *  owner's alone, also when the other seats have a name. */
function soloPlace(plays: readonly BgPlay[], account: number | undefined): number | undefined {
  const count = new Map<number, number>()
  for (const { playerScores: s, locationRefId: place } of plays)
    if (place !== undefined && s.length === 1 && s[0]?.playerRefId === account)
      count.set(place, (count.get(place) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/** Throws a readable message when the file is not a BG Stats export with games in it. */
export function parseBgStats(text: string): BoardPlay[] {
  let data: Partial<BgExport> | null
  try {
    data = JSON.parse(text) as Partial<BgExport> | null
  } catch {
    throw new Error('Il file non si legge: serve l’export JSON di BG Stats.')
  }
  const { games, players, plays, locations = [], userInfo } = data ?? {}
  if (!Array.isArray(games) || !Array.isArray(players) || !Array.isArray(plays))
    throw new Error('Questo file non è un export di BG Stats.')
  // Solo games are often logged under a second player, named like the BoardGameGeek account.
  const username = userInfo?.bggUsername?.toLowerCase()
  const account = players.find((p) => p.name.toLowerCase() === username)?.id
  const alone = soloPlace(plays, account)
  const names = new Map(players.map((p) => [p.id, p.id === userInfo?.meRefId || p.id === account ? ME : p.name]))
  const places = new Map(locations.map((l) => [l.id, l.name]))
  const byId = new Map(games.map((g) => [g.id, g]))
  const found = plays.flatMap((p): BoardPlay[] => {
    const game = byId.get(p.gameRefId)
    if (!game || p.ignored) return []
    return [
      {
        id: p.uuid,
        game: String(game.bggId || game.name.trim()),
        name: game.name.trim(),
        at: p.playDate.slice(0, 16),
        minutes: p.durationMin || null,
        place: places.get(p.locationRefId ?? -1) ?? '',
        coop: game.cooperative === true,
        alone: p.playerScores.length === 1 || (alone !== undefined && p.locationRefId === alone),
        seats: p.playerScores.map((s) => ({
          player: names.get(s.playerRefId) ?? '?',
          role: (s.teamRole || s.role || '').trim(),
          score: (s.score ?? '').trim(),
          winner: s.winner === true,
        })),
        variant: (p.board ?? '').trim(),
        comment: (p.comments ?? '').trim(),
      },
    ]
  })
  if (found.length === 0) throw new Error('Nel file non ci sono partite.')
  return found
}

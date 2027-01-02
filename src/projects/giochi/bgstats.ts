import type { BoardGame, BoardGameStatus, BoardPlay } from '../../lib/db'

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
type Flag = number | boolean | null
/** The wishlist and "want in trade" flags are left out: BG Stats keeps them on sold titles too, so they say nothing. */
interface BgCopy {
  statusOwned?: Flag
  statusPreordered?: Flag
  statusPrevOwned?: Flag
  statusForTrade?: Flag
  metaData?: string | null
}
interface BgGame extends Named {
  bggId?: number
  cooperative?: boolean
  isExpansion?: number | boolean
  highestWins?: boolean
  minPlayerCount?: number
  maxPlayerCount?: number
  minPlayTime?: number
  maxPlayTime?: number
  rating?: number
  copies?: BgCopy[] | null
  metaData?: string | null
}
interface BgExport {
  games: BgGame[]
  players: Named[]
  locations?: Named[]
  plays: BgPlay[]
  userInfo?: { meRefId?: number; bggUsername?: string }
}

/** The place of the solo games, for who logs them under a second player: where the account's player is most often alone at the table. Every game there is the
 *  owner's alone, also when the other seats have a name. */
function soloPlace(plays: readonly BgPlay[], account: number | undefined): number | undefined {
  const count = new Map<number, number>()
  for (const { playerScores: s, locationRefId: place } of plays)
    if (place !== undefined && s.length === 1 && s[0]?.playerRefId === account)
      count.set(place, (count.get(place) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
}

const gameKey = (g: BgGame) => String(g.bggId || g.name.trim())

/** BG Stats keeps some fields as JSON inside a string. */
function inner(text: string | null | undefined): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(text || '{}')
    return v !== null && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** The day it last became owned. CollectionHistory is { YYYYMMDD: status }, where the lowest bit means owned. */
function ownedSince(history: unknown): string {
  let since = ''
  for (const [day, status] of Object.entries((history ?? {}) as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    if (Number(status) % 2 !== 1) since = ''
    else since ||= day.replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3')
  }
  return since
}

/** One status per title, also with more than one copy: what is here wins over what is coming, then over what is gone. */
function readStatus(copies: readonly BgCopy[]): BoardGameStatus {
  if (copies.some((c) => c.statusOwned)) return 'owned'
  if (copies.some((c) => c.statusPreordered)) return 'coming'
  return copies.some((c) => c.statusPrevOwned) ? 'past' : 'other'
}

function readGame(g: BgGame): BoardGame {
  const copy = g.copies?.find((c) => c.statusOwned)
  const paid = inner(copy?.metaData)
  const amount = Number(paid.PricePaid)
  const currency = paid.PricePaidCurrency
  return {
    id: gameKey(g),
    name: g.name.trim(),
    owned: copy !== undefined,
    status: readStatus(g.copies ?? []),
    forTrade: g.copies?.some((c) => c.statusOwned && c.statusForTrade) ?? false,
    expansion: Boolean(g.isExpansion),
    minPlayers: g.minPlayerCount || null,
    maxPlayers: g.maxPlayerCount || null,
    minMinutes: g.minPlayTime || null,
    maxMinutes: g.maxPlayTime || null,
    lowWins: g.highestWins === false,
    rating: g.rating ? g.rating / 10 : null,
    since: copy ? ownedSince(inner(g.metaData).CollectionHistory) : '',
    price: amount > 0 && typeof currency === 'string' && /^[A-Z]{3}$/.test(currency) ? { amount, currency } : null,
  }
}

/** Throws a readable message when the file is not a BG Stats export with games in it. */
export function parseBgStats(text: string): { plays: BoardPlay[]; games: BoardGame[] } {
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
  const alone = userInfo?.meRefId && account !== userInfo.meRefId ? soloPlace(plays, account) : undefined
  const names = new Map(players.map((p) => [p.id, p.id === userInfo?.meRefId || p.id === account ? ME : p.name]))
  const places = new Map(locations.map((l) => [l.id, l.name]))
  const byId = new Map(games.map((g) => [g.id, g]))
  const found = plays.flatMap((p): BoardPlay[] => {
    const game = byId.get(p.gameRefId)
    if (!game || p.ignored) return []
    return [
      {
        id: p.uuid,
        game: gameKey(game),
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
  return { plays: found, games: games.map(readGame) }
}

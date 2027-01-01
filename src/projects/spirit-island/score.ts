// Spirit Island scoring (rulebook, "Scoring"):
//   Victory: 5 x Difficulty + 10 + 2 per Invader Card left in the deck.
//   Defeat:  2 x Difficulty + 1 per Invader Card not in the deck (discard + face-up under the actions).
//   Both:    +1 per X living Dahan, -1 per X Blight on the island (X = players; whole groups only).
// Adversary difficulties: the owner's printed table (2027-01-01) is the law, also where a source
// disagrees (England 6 is 11 there, 10 in the rulebook).
// Scenarios: the rulebooks' Difficulty Charts (base game and Branch & Claw) for what they
// cover; the expansions from mindwanderer.net/si/stats.html and scepheo.com/tools/spirit-island, which agree.

/** The boxes, in order of release: the menus are grouped by them. */
export const BOXES = ['Gioco base', 'Branch & Claw', 'Promo Pack 2', 'Jagged Earth', 'Nature Incarnate'] as const
export type Box = (typeof BOXES)[number]

export interface Adversary {
  id: string
  name: string
  /** The name in English, to look it up. */
  english: string
  box: Box
  /** Difficulty at levels 0 to 6. */
  levels: readonly [number, number, number, number, number, number, number]
}

export const ADVERSARIES: readonly Adversary[] = [
  {
    id: 'prussia',
    name: 'Brandeburgo-Prussia',
    english: 'Brandenburg-Prussia',
    box: 'Gioco base',
    levels: [1, 2, 4, 6, 7, 9, 10],
  },
  { id: 'england', name: 'Inghilterra', english: 'England', box: 'Gioco base', levels: [1, 3, 4, 6, 7, 9, 11] },
  { id: 'sweden', name: 'Svezia', english: 'Sweden', box: 'Gioco base', levels: [1, 2, 3, 5, 6, 7, 8] },
  {
    id: 'france',
    name: 'Francia (piantagioni)',
    english: 'France',
    box: 'Branch & Claw',
    levels: [2, 3, 5, 7, 8, 9, 10],
  },
  {
    id: 'habsburg',
    name: 'Asburgo (bestiame)',
    english: 'Habsburg Monarchy',
    box: 'Jagged Earth',
    levels: [2, 3, 5, 6, 8, 9, 10],
  },
  { id: 'russia', name: 'Russia', english: 'Russia', box: 'Jagged Earth', levels: [1, 3, 4, 6, 7, 9, 11] },
  { id: 'scotland', name: 'Scozia', english: 'Scotland', box: 'Promo Pack 2', levels: [1, 3, 4, 6, 7, 8, 10] },
  {
    id: 'mining',
    name: 'Asburgo (spedizione mineraria)',
    english: 'Habsburg Mining Expedition',
    box: 'Nature Incarnate',
    levels: [1, 3, 4, 5, 7, 9, 10],
  },
]

export interface Scenario {
  id: string
  name: string
  box: Box
  difficulty: number
  /** The printed difficulty depends on how it is played: the page asks to check it. */
  varies?: true
}

export const SCENARIOS: readonly Scenario[] = [
  { id: 'blitz', name: 'Blitz', box: 'Gioco base', difficulty: 0 },
  { id: 'heart', name: 'Guard the Isle’s Heart', box: 'Gioco base', difficulty: 0 },
  { id: 'terror', name: 'Rituals of Terror', box: 'Gioco base', difficulty: 3 },
  { id: 'insurrection', name: 'Dahan Insurrection', box: 'Gioco base', difficulty: 4 },
  { id: 'second-wave', name: 'Second Wave', box: 'Branch & Claw', difficulty: 0, varies: true },
  { id: 'forgotten', name: 'Powers Long Forgotten', box: 'Branch & Claw', difficulty: 1, varies: true },
  { id: 'shores', name: 'Ward the Shores', box: 'Branch & Claw', difficulty: 2 },
  { id: 'flame', name: 'Rituals of the Destroying Flame', box: 'Branch & Claw', difficulty: 3 },
  { id: 'elemental', name: 'Elemental Invocation', box: 'Jagged Earth', difficulty: 1, varies: true },
  { id: 'theft', name: 'Despicable Theft', box: 'Jagged Earth', difficulty: 2 },
  { id: 'river', name: 'The Great River', box: 'Jagged Earth', difficulty: 3 },
  { id: 'diversity', name: 'A Diversity of Spirits', box: 'Promo Pack 2', difficulty: 0 },
  { id: 'terrains', name: 'Varied Terrains', box: 'Promo Pack 2', difficulty: 2 },
  { id: 'destiny', name: 'Destiny Unfolds', box: 'Nature Incarnate', difficulty: -1, varies: true },
  { id: 'surges', name: 'Surges of Colonization', box: 'Nature Incarnate', difficulty: 2 },
  { id: 'surges-large', name: 'Surges of Colonization (ondate grandi)', box: 'Nature Incarnate', difficulty: 7 },
]

export const MAPS = ['standard', 'thematic-tokens', 'thematic'] as const
export type MapKind = (typeof MAPS)[number]
export const MAP_DIFFICULTY: Record<MapKind, number> = { standard: 0, 'thematic-tokens': 1, thematic: 3 }

export interface Game {
  won: boolean
  players: number
  /** '' = none. */
  adversary: string
  level: number
  /** '' = none. */
  scenario: string
  map: MapKind
  /** By hand, on top of the sum: variable scenarios, two adversaries, house rules. */
  adjust: number
  /** Two fields on purpose: left in the deck (victory) and out of the deck (defeat) are different counts. */
  cardsLeft: number
  cardsOut: number
  dahan: number
  blight: number
}

export const NEW_GAME: Game = {
  won: true,
  players: 2,
  adversary: '',
  level: 0,
  scenario: '',
  map: 'standard',
  adjust: 0,
  cardsLeft: 0,
  cardsOut: 0,
  dahan: 0,
  blight: 0,
}

export function difficulty(g: Game): number {
  return (
    (ADVERSARIES.find((a) => a.id === g.adversary)?.levels[g.level] ?? 0) +
    (SCENARIOS.find((s) => s.id === g.scenario)?.difficulty ?? 0) +
    MAP_DIFFICULTY[g.map] +
    g.adjust
  )
}

export function score(g: Game) {
  const d = difficulty(g)
  const parts = {
    difficulty: d * (g.won ? 5 : 2),
    win: g.won ? 10 : 0,
    cards: g.won ? g.cardsLeft * 2 : g.cardsOut,
    dahan: Math.floor(g.dahan / g.players),
    blight: Math.floor(g.blight / g.players),
  }
  return { ...parts, total: parts.difficulty + parts.win + parts.cards + parts.dahan - parts.blight }
}

/** Whatever was stored, made into a valid game. */
export function sanitizeGame(raw: unknown): Game {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Game, unknown>>
  const int = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fallback
  return {
    won: r.won !== false,
    players: int(r.players, 1, 6, NEW_GAME.players),
    adversary: ADVERSARIES.find((a) => a.id === r.adversary)?.id ?? '',
    level: int(r.level, 0, 6, 0),
    scenario: SCENARIOS.find((s) => s.id === r.scenario)?.id ?? '',
    map: MAPS.find((m) => m === r.map) ?? 'standard',
    adjust: int(r.adjust, -20, 20, 0),
    cardsLeft: int(r.cardsLeft, 0, 99, 0),
    cardsOut: int(r.cardsOut, 0, 99, 0),
    dahan: int(r.dahan, 0, 99, 0),
    blight: int(r.blight, 0, 99, 0),
  }
}

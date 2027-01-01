import type { BoardPlay } from '../../lib/db'
import { ME } from '../giochi/bgstats'
import { ADVERSARIES, MAP_DIFFICULTY } from './score'
import { spiritName } from './spiritNames'

// How the owner logs Spirit Island in BG Stats, read from a game of the board games history. Pure. Nothing read here is
// stored: a better rule applies at once to every game already imported.

/** Spirit Island on BoardGameGeek: its key in the board games history. */
export const SPIRIT_ISLAND = '162886'

export interface SpiritPlay {
  id: string
  at: string // YYYY-MM-DD HH:mm
  won: boolean
  adversary: string // an id of ADVERSARIES; '' = not known
  level: number | null // with the adversary
  difficulty: number | null
  thematic: boolean
  score: number | null
  minutes: number | null
  seats: { player: string; spirits: string[] }[]
  place: string
  note: string // what was written in BG Stats: variant and comment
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

export function readSpiritPlay(p: BoardPlay): SpiritPlay {
  const found = readAdversary(p.variant) ?? readAdversary(p.comment)
  const base = ADVERSARIES.find((a) => a.id === found?.adversary)?.levels[found?.level ?? 0]
  const seats = p.seats.map((s) => ({
    player: s.player,
    spirits: s.role
      .split(/[/／]/)
      .filter((x) => x.trim() !== '')
      .map(spiritName),
  }))
  const points = p.seats[0]?.score ?? ''
  return {
    id: p.id,
    at: p.at,
    won: p.seats.some((s) => s.winner),
    adversary: found?.adversary ?? '',
    level: found?.level ?? null,
    difficulty: base === undefined ? null : base + (found?.thematic ? MAP_DIFFICULTY['thematic-tokens'] : 0),
    thematic: found?.thematic ?? false,
    score: /^-?\d+$/.test(points) ? Number(points) : null,
    minutes: p.minutes,
    // Alone, each spirit may have been logged as a player of its own.
    seats: p.alone ? [{ player: ME, spirits: seats.flatMap((s) => s.spirits) }] : seats,
    place: p.place,
    note: [p.variant, p.comment].filter(Boolean).join(' · '),
  }
}

// The spirits, as printed, and the reading of names typed by hand ("Ember eyed Behemot").

export interface Spirit {
  name: string
  box: string
  /** As printed on the board. */
  complexity: 'bassa' | 'media' | 'alta' | 'molto alta'
  /** The five bars on the back of the board, 1 to 5, in the order of POWERS. They compare one spirit's own powers. */
  powers: readonly [number, number, number, number, number]
}

export const POWERS = ['Offesa', 'Controllo', 'Paura', 'Difesa', 'Utilità'] as const

export const SPIRIT_INFO: readonly Spirit[] = [
  { name: 'Lightning’s Swift Strike', box: 'Gioco base', complexity: 'bassa', powers: [5, 2, 3, 1, 2] },
  { name: 'River Surges in Sunlight', box: 'Gioco base', complexity: 'bassa', powers: [4, 5, 1, 1, 4] },
  { name: 'Shadows Flicker Like Flame', box: 'Gioco base', complexity: 'bassa', powers: [4, 3, 5, 1, 1] },
  { name: 'Vital Strength of the Earth', box: 'Gioco base', complexity: 'bassa', powers: [2, 3, 1, 5, 3] },
  { name: 'Thunderspeaker', box: 'Gioco base', complexity: 'media', powers: [4, 5, 3, 2, 1] },
  { name: 'A Spread of Rampant Green', box: 'Gioco base', complexity: 'media', powers: [4, 3, 2, 5, 4] },
  { name: 'Bringer of Dreams and Nightmares', box: 'Gioco base', complexity: 'alta', powers: [1, 2, 5, 2, 2] },
  { name: 'Ocean’s Hungry Grasp', box: 'Gioco base', complexity: 'alta', powers: [5, 4, 4, 3, 2] },
  { name: 'Keeper of the Forbidden Wilds', box: 'Branch & Claw', complexity: 'media', powers: [5, 2, 1, 4, 3] },
  { name: 'Sharp Fangs Behind the Leaves', box: 'Branch & Claw', complexity: 'media', powers: [3, 3, 4, 2, 1] },
  { name: 'Heart of the Wildfire', box: 'Promo (Feather & Flame)', complexity: 'alta', powers: [5, 3, 4, 1, 2] },
  {
    name: 'Serpent Slumbering Beneath the Island',
    box: 'Promo (Feather & Flame)',
    complexity: 'alta',
    powers: [2, 2, 2, 4, 5],
  },
  { name: 'Downpour Drenches the World', box: 'Promo (Feather & Flame)', complexity: 'alta', powers: [2, 3, 1, 5, 3] },
  { name: 'Finder of Paths Unseen', box: 'Promo (Feather & Flame)', complexity: 'molto alta', powers: [1, 5, 1, 2, 2] },
  { name: 'Fractured Days Split the Sky', box: 'Jagged Earth', complexity: 'molto alta', powers: [1, 2, 1, 3, 5] },
  { name: 'Grinning Trickster Stirs Up Trouble', box: 'Jagged Earth', complexity: 'media', powers: [4, 3, 2, 5, 4] },
  { name: 'Lure of the Deep Wilderness', box: 'Jagged Earth', complexity: 'media', powers: [4, 4, 4, 2, 1] },
  { name: 'Many Minds Move as One', box: 'Jagged Earth', complexity: 'media', powers: [1, 5, 5, 5, 1] },
  { name: 'Shifting Memory of Ages', box: 'Jagged Earth', complexity: 'media', powers: [1, 2, 2, 4, 5] },
  { name: 'Shroud of Silent Mist', box: 'Jagged Earth', complexity: 'alta', powers: [4, 4, 5, 2, 1] },
  { name: 'Starlight Seeks Its Form', box: 'Jagged Earth', complexity: 'molto alta', powers: [1, 1, 1, 2, 2] },
  { name: 'Stone’s Unyielding Defiance', box: 'Jagged Earth', complexity: 'media', powers: [4, 2, 1, 5, 2] },
  { name: 'Vengeance as a Burning Plague', box: 'Jagged Earth', complexity: 'alta', powers: [5, 2, 3, 1, 1] },
  { name: 'Volcano Looming High', box: 'Jagged Earth', complexity: 'media', powers: [5, 1, 2, 1, 3] },
  { name: 'Devouring Teeth Lurk Underfoot', box: 'Horizons', complexity: 'bassa', powers: [5, 2, 2, 1, 1] },
  { name: 'Eyes Watch from the Trees', box: 'Horizons', complexity: 'bassa', powers: [2, 3, 4, 5, 1] },
  { name: 'Fathomless Mud of the Swamp', box: 'Horizons', complexity: 'bassa', powers: [3, 2, 3, 3, 2] },
  { name: 'Rising Heat of Stone and Sand', box: 'Horizons', complexity: 'bassa', powers: [5, 3, 1, 2, 3] },
  { name: 'Sun-Bright Whirlwind', box: 'Horizons', complexity: 'bassa', powers: [3, 5, 1, 1, 3] },
  { name: 'Breath of Darkness Down Your Spine', box: 'Nature Incarnate', complexity: 'alta', powers: [2, 4, 5, 1, 2] },
  { name: 'Dances Up Earthquakes', box: 'Nature Incarnate', complexity: 'molto alta', powers: [5, 2, 2, 3, 4] },
  { name: 'Ember-Eyed Behemoth', box: 'Nature Incarnate', complexity: 'media', powers: [5, 1, 1, 1, 2] },
  { name: 'Hearth-Vigil', box: 'Nature Incarnate', complexity: 'media', powers: [3, 1, 2, 4, 4] },
  { name: 'Relentless Gaze of the Sun', box: 'Nature Incarnate', complexity: 'alta', powers: [5, 1, 3, 2, 3] },
  { name: 'Towering Roots of the Jungle', box: 'Nature Incarnate', complexity: 'media', powers: [1, 3, 2, 5, 2] },
  { name: 'Wandering Voice Keens Delirium', box: 'Nature Incarnate', complexity: 'alta', powers: [2, 5, 3, 1, 2] },
  { name: 'Wounded Waters Bleeding', box: 'Nature Incarnate', complexity: 'alta', powers: [4, 5, 2, 1, 1] },
]

export const SPIRITS: readonly string[] = SPIRIT_INFO.map((s) => s.name)

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

function pairs(s: string): string[] {
  return Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2))
}

/** How alike two names are, 0 to 1, by the pairs of letters they share (Dice). */
function likeness(a: string, b: string): number {
  const left = pairs(b)
  const total = a.length - 1 + left.length
  let shared = 0
  for (const p of pairs(a)) {
    const i = left.indexOf(p)
    if (i < 0) continue
    left.splice(i, 1)
    shared++
  }
  return total > 0 ? (2 * shared) / total : 0
}

/** The spirit meant by a typed name; the name as it is when none is close enough. */
export function spiritName(typed: string): string {
  const t = letters(typed)
  let best = typed.trim()
  let most = 0.7
  for (const s of SPIRITS) {
    const l = likeness(t, letters(s))
    if (l > most) [best, most] = [s, l]
  }
  return best
}

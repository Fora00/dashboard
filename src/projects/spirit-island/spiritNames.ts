// The spirits, as printed, and the reading of names typed by hand ("Ember eyed Behemot").

export interface Spirit {
  name: string
  box: string
  /** As printed on the board. */
  complexity: 'bassa' | 'media' | 'alta' | 'molto alta'
}

export const SPIRIT_INFO: readonly Spirit[] = [
  { name: 'Lightning’s Swift Strike', box: 'Gioco base', complexity: 'bassa' },
  { name: 'River Surges in Sunlight', box: 'Gioco base', complexity: 'bassa' },
  { name: 'Shadows Flicker Like Flame', box: 'Gioco base', complexity: 'bassa' },
  { name: 'Vital Strength of the Earth', box: 'Gioco base', complexity: 'bassa' },
  { name: 'Thunderspeaker', box: 'Gioco base', complexity: 'media' },
  { name: 'A Spread of Rampant Green', box: 'Gioco base', complexity: 'media' },
  { name: 'Bringer of Dreams and Nightmares', box: 'Gioco base', complexity: 'alta' },
  { name: 'Ocean’s Hungry Grasp', box: 'Gioco base', complexity: 'alta' },
  { name: 'Keeper of the Forbidden Wilds', box: 'Branch & Claw', complexity: 'media' },
  { name: 'Sharp Fangs Behind the Leaves', box: 'Branch & Claw', complexity: 'media' },
  { name: 'Heart of the Wildfire', box: 'Promo (Feather & Flame)', complexity: 'alta' },
  { name: 'Serpent Slumbering Beneath the Island', box: 'Promo (Feather & Flame)', complexity: 'alta' },
  { name: 'Downpour Drenches the World', box: 'Promo (Feather & Flame)', complexity: 'alta' },
  { name: 'Finder of Paths Unseen', box: 'Promo (Feather & Flame)', complexity: 'molto alta' },
  { name: 'Fractured Days Split the Sky', box: 'Jagged Earth', complexity: 'molto alta' },
  { name: 'Grinning Trickster Stirs Up Trouble', box: 'Jagged Earth', complexity: 'media' },
  { name: 'Lure of the Deep Wilderness', box: 'Jagged Earth', complexity: 'media' },
  { name: 'Many Minds Move as One', box: 'Jagged Earth', complexity: 'media' },
  { name: 'Shifting Memory of Ages', box: 'Jagged Earth', complexity: 'media' },
  { name: 'Shroud of Silent Mist', box: 'Jagged Earth', complexity: 'alta' },
  { name: 'Starlight Seeks Its Form', box: 'Jagged Earth', complexity: 'molto alta' },
  { name: 'Stone’s Unyielding Defiance', box: 'Jagged Earth', complexity: 'media' },
  { name: 'Vengeance as a Burning Plague', box: 'Jagged Earth', complexity: 'alta' },
  { name: 'Volcano Looming High', box: 'Jagged Earth', complexity: 'media' },
  { name: 'Devouring Teeth Lurk Underfoot', box: 'Horizons', complexity: 'bassa' },
  { name: 'Eyes Watch from the Trees', box: 'Horizons', complexity: 'bassa' },
  { name: 'Fathomless Mud of the Swamp', box: 'Horizons', complexity: 'bassa' },
  { name: 'Rising Heat of Stone and Sand', box: 'Horizons', complexity: 'bassa' },
  { name: 'Sun-Bright Whirlwind', box: 'Horizons', complexity: 'bassa' },
  { name: 'Breath of Darkness Down Your Spine', box: 'Nature Incarnate', complexity: 'alta' },
  { name: 'Dances Up Earthquakes', box: 'Nature Incarnate', complexity: 'molto alta' },
  { name: 'Ember-Eyed Behemoth', box: 'Nature Incarnate', complexity: 'media' },
  { name: 'Hearth-Vigil', box: 'Nature Incarnate', complexity: 'media' },
  { name: 'Relentless Gaze of the Sun', box: 'Nature Incarnate', complexity: 'alta' },
  { name: 'Towering Roots of the Jungle', box: 'Nature Incarnate', complexity: 'media' },
  { name: 'Wandering Voice Keens Delirium', box: 'Nature Incarnate', complexity: 'alta' },
  { name: 'Wounded Waters Bleeding', box: 'Nature Incarnate', complexity: 'alta' },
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

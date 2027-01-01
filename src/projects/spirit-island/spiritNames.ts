// The spirits by box, with the names as printed, and the reading of names typed by hand ("Ember eyed Behemot").

export const SPIRITS: readonly string[] = [
  // Base game
  'Lightning’s Swift Strike',
  'River Surges in Sunlight',
  'Shadows Flicker Like Flame',
  'Vital Strength of the Earth',
  'Thunderspeaker',
  'A Spread of Rampant Green',
  'Bringer of Dreams and Nightmares',
  'Ocean’s Hungry Grasp',
  // Branch & Claw
  'Keeper of the Forbidden Wilds',
  'Sharp Fangs Behind the Leaves',
  // Promo packs
  'Heart of the Wildfire',
  'Serpent Slumbering Beneath the Island',
  'Downpour Drenches the World',
  'Finder of Paths Unseen',
  // Jagged Earth
  'Fractured Days Split the Sky',
  'Grinning Trickster Stirs Up Trouble',
  'Lure of the Deep Wilderness',
  'Many Minds Move as One',
  'Shifting Memory of Ages',
  'Shroud of Silent Mist',
  'Starlight Seeks Its Form',
  'Stone’s Unyielding Defiance',
  'Vengeance as a Burning Plague',
  'Volcano Looming High',
  // Horizons
  'Devouring Teeth Lurk Underfoot',
  'Eyes Watch from the Trees',
  'Fathomless Mud of the Swamp',
  'Rising Heat of Stone and Sand',
  'Sun-Bright Whirlwind',
  // Nature Incarnate
  'Breath of Darkness Down Your Spine',
  'Dances Up Earthquakes',
  'Ember-Eyed Behemoth',
  'Hearth-Vigil',
  'Relentless Gaze of the Sun',
  'Towering Roots of the Jungle',
  'Wandering Voice Keens Delirium',
  'Wounded Waters Bleeding',
]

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

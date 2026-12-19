import { normalize as fold } from '../../lib/fuzzy'

/** Lowercase, accents and apostrophes stripped, single spaces: the matching form of Cucina's searches. */
export function normalize(s: string): string {
  return fold(s)
    .replace(/[’']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

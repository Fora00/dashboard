// "Called off": one rule for every source (pure, tested in pipeline.test.ts).
// A source that says it with a flag (iCal STATUS, Open Data Hub) sets
// RawEvent.cancelled itself; here only what the texts say.

const WORD = '(?:annullat[oaie]|abgesagt|cancelled|canceled)'
/** The word as a mark on the title: at the start or after a separator / bracket ("ANNULLATO - X", "X (annullato)"). */
const MARK = new RegExp(
  `^\\W*(?:evento\\s+)?${WORD}\\s*(?=[-–—:|!)\\]]|$)|[-–—:|([*]\\s*(?:evento\\s+)?${WORD}(?=\\W|$)`,
  'i',
)
/** In capitals inside a mixed-case title ("Concerto ANNULLATO"); a title all in capitals says nothing this way. */
const SHOUTED = /\bANNULLAT[OAIE]\b/
/** The text opens with it ("Evento annullato"), and it is not a rain clause. */
const TEXT =
  /^\W*(?:l['’]\s*|lo\s+|il\s+)?(?:evento|spettacolo|concerto|incontro|appuntamento)\s+(?:(?:è|e['’])\s+(?:stato\s+)?)?annullato\b(?!\s+(?:in caso|se)\b)/i

export function saysCancelled(title: string, text: string): boolean {
  return MARK.test(title) || (/\p{Ll}/u.test(title) && SHOUTED.test(title)) || TEXT.test(text)
}

/** The title without its mark, to compare it with the copies that do not have it. */
export function withoutCancelled(title: string): string {
  return title.replace(new RegExp(`(?:evento\\s+)?\\b${WORD}\\b`, 'gi'), ' ')
}

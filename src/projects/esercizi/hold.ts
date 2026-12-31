/** The time to hold, read from a dose written in words ("30-45 secondi per lato, 2 volte."). null when the dose is not
 *  one clear held time: repetitions, breaths, or two different times. With a range, the lower end. */
export function holdOf(dose: string): { seconds: number; perSide: boolean } | null {
  const [match, more] = dose.matchAll(/(\d+)(?:-\d+)? secondi(?! di pausa)/g)
  if (!match || more) return null
  // "30 secondi per lato e 30 al centro": three positions, not two sides.
  const perSide = /secondi per (lato|mano)(?! e \d)/.test(dose)
  return { seconds: Number(match[1]), perSide }
}

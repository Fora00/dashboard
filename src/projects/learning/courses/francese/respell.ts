// The French respelling rules (legend: PRON_FULL in ./b.pron.ts), checked on any `[pron]`.
import { broken } from '../respellText'

const CAPS = /[A-ZÉÈÒÜÖÕÃẼ]/

/** Whether a [ ] holds a transcription: legend letters only, with "-" or a capitalised syllable (prose has neither). */
export const looksLikePron = (p: string): boolean =>
  /[-]|[A-ZÉÈÒÜÖÕÃẼ]{2,}/.test(p) && /^[A-Za-zçéèòëüöõãẽÉÈÒÜÖÕÃẼ\-\s/,.?!'()…]+$/.test(p)

const syllables = (p: string): string[] => p.split(/[-\s/]+/).filter(Boolean)

/** The legend's rules that a respelling breaks. */
export function problems(pron: string): string[] {
  const syls = syllables(pron)
  return broken({
    'legend symbols only (no Ë, no IPA nasals, no ó ô â ê î û à)':
      !pron.includes('Ë') && !/[\u0303ɛɑœɔ]/.test(pron) && !/[óôâêîûà]/i.test(pron),
    'no n/m after a nasal vowel': !syls.some((s) => /[õãẽÕÃẼ][nmNM]/.test(s)),
    'the semivowel as y, never i + vowel': !/[iI][õãẽÕÃẼéèÉÈ]/.test(pron),
    'the stressed syllable all in capitals': !syls.some(
      (s) => CAPS.test(s) && /[a-zçéèòüöõãẽ]/.test(s.replace(/ë/g, '')),
    ),
    'the weak e as ë (le de ne…)': !syls.some((t) => /^(le|de|ne|je|me|te|se|ce|que)$/.test(t)),
  })
}

/** In a dictionary entry the stress is on the last syllable of the group that does not end in ë, and only there. */
export function stressedLast(pron: string): boolean {
  const syls = syllables(pron)
  const last = syls.map((s) => !s.endsWith('ë')).lastIndexOf(true)
  return syls.every((s, i) => CAPS.test(s) === (i === last))
}

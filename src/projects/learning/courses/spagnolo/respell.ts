// Mechanical check for the spagnolo respelling: spelling -> expected respelling by the legend in
// spagnolo.pron.ts, compared (loosely) with the `word [pron]` pairs found in the course text.

import { broken, plainText, type Pair } from '../respellText'

const V = 'aeiouáéíóúü'

/** Letters-only expected respelling of a single Spanish word (no stress, no syllables). */
export function expected(word: string): string {
  const w = word.toLowerCase().normalize('NFC')
  let out = ''
  for (let i = 0; i < w.length; i++) {
    const c = w[i]!
    const n = w[i + 1] ?? ''
    const p = w[i - 1] ?? ''
    const front = 'eéií'.includes(n)
    switch (c) {
      case 'h':
        break
      case 'c':
        if (n === 'h') {
          out += 'c' + ('aou'.includes(w[i + 2] ?? '') ? 'i' : '')
          i++
        } else out += front ? 'th' : 'k'
        break
      case 'q':
        out += 'k'
        if (n === 'u') i++
        break
      case 'z':
        out += 'th'
        break
      case 'j':
        out += 'h'
        break
      case 'g':
        if (n === 'u' && 'eéií'.includes(w[i + 2] ?? '')) {
          out += 'gh'
          i++
        } else out += front ? 'h' : 'g'
        break
      case 'ü':
        out += 'u'
        break
      case 'l':
        if (n === 'l') {
          out += 'y'
          i++
        } else out += 'l'
        break
      case 'r':
        if (n === 'r') {
          out += 'rr'
          i++
        } else out += i === 0 || 'nls'.includes(p) ? 'rr' : 'r'
        break
      case 'ñ':
        out += 'gn'
        break
      case 'v':
        out += 'b'
        break
      case 'x':
        out += i === 0 ? 's' : 'ks'
        break
      case 'y':
        out += i === w.length - 1 && V.includes(p) ? 'i' : 'y'
        break
      case 'á':
        out += 'a'
        break
      case 'é':
        out += 'e'
        break
      case 'í':
        out += 'i'
        break
      case 'ó':
        out += 'o'
        break
      case 'ú':
        out += 'u'
        break
      case 'u':
        if (p === 'q' || (p === 'g' && front)) break
        out += 'u'
        break
      default:
        out += c
    }
  }
  return out
}

/** `word [pron]` pairs in a lesson/card text (tags stripped). */
export function pairs(html: string): Pair[] {
  const out: Pair[] = []
  for (const m of plainText(html).matchAll(/([^\s[\]]+(?:\s+[^\s[\]]+){0,3})\s*\[([A-Za-z' -]{2,40})\]/g)) {
    const pron = m[2]!.trim()
    const n = pron.split(/\s+/).length
    const words = m[1]!
      .split(/\s+/)
      .slice(-n)
      .map((x) => x.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''))
    if (words.some((x) => !x)) continue
    out.push({ word: words.join(' '), pron })
  }
  return out
}

/** Normalise the allowed variants: seseo (th/s), ss/s, dh/d. */
const norm = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[-\s']/g, '')
    .replace(/th/g, 's')
    .replace(/ss/g, 's')
    .replace(/dh/g, 'd')

/** Whether the respelling spells the words out letter by letter, by the legend. */
export const spelledOut = (words: string, pron: string): boolean =>
  norm(
    words
      .replace(/[¿?¡!,.]/g, '')
      .split(/\s+/)
      .map(expected)
      .join(''),
  ) === norm(pron)

/** The legend's rules that hold wherever a respelling is written, a course lesson included. */
export const problems = ({ word, pron }: Pair): string[] =>
  broken({
    'k, not c, before u (c = ch)': !/(^|[ -])[Cc][uU]/.test(pron),
    'initial r as rr': !(/^r[aeiouáéíóú]/i.test(word) && /^r[aeiou]/i.test(pron)),
  })

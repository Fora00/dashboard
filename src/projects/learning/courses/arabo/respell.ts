// Mechanical check for the arabo respelling (legend in pron.ts). Every `arabic [pron]` pair is compared on
// (1) vowels written with harakat = syllables of the respelling, (2) the CAPS syllable = the stress that the MSA
// rule predicts from the respelling itself (pausal pronunciation, the article al- never stressed) and (3) the
// consonant skeleton (vowels, w/y and long-vowel carriers ignored; shadda doubles; tanwin adds n).

const HARAKAT = /[\u064B-\u0650]/g // tanwin fath/damm/kasr, fatha, damma, kasra
const TANWIN = /[\u064B-\u064D]/
const SHADDA = '\u0651'
const MARKS = /[\u064B-\u0652\u0670]/
const ARABIC_LETTER = /[\u0621-\u063F\u0641-\u064A\u0671]/ // tatweel U+0640 excluded
const SUN = new Set('تثدذرزسشصضطظلن')

export interface Pair {
  word: string
  pron: string
}

/** `arabic words [pron]` pairs in a lesson/card text (tags stripped). */
export function pairs(html: string): Pair[] {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ')
  const out: Pair[] = []
  for (const m of text.matchAll(/([^\s[\]]+(?:\s+[^\s[\]]+){0,9})\s*\[([A-Za-zʿʾṣṢḍḌṭṬẓẒḥḤ.,!?;: -]{2,120})\]/g)) {
    const pron = m[2]!
      .replace(/[.,!?;:]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    const n = pron.split(/\s+/).length
    const words = m[1]!
      .split(/\s+/)
      .slice(-n)
      .map((x) => x.replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu, ''))
    if (words.length !== n || words.some((x) => !ARABIC_LETTER.test(x))) continue
    out.push({ word: words.join(' '), pron })
  }
  return out
}

const hasArticle = (w: string) => /^[\u0627\u0671]\u0644/.test(w.replace(/\u0640/g, ''))

/** Vowel nuclei written in a vocalized Arabic word: harakat + tanwin, plus the bare alif of the article. */
export function arVowelCount(w: string): number {
  return (w.match(HARAKAT) ?? []).length + (hasArticle(w) ? 1 : 0)
}

/** Arabic words (2+ letters) of a text written with no haraka at all. */
export function unvocalized(html: string, ok: Set<string>): string[] {
  const text = html.replace(/<[^>]+>/g, ' ')
  const out: string[] = []
  for (const t of text.match(/[\u0600-\u06FF]+/g) ?? []) {
    const letters = t.split('').filter((ch) => ARABIC_LETTER.test(ch)).length
    if (letters >= 2 && !MARKS.test(t) && !ok.has(t.replace(/\u0640/g, ''))) out.push(t)
  }
  return out
}

export const pronSyllables = (p: string): number => p.split('-').filter(Boolean).length

const DIGRAPH: [RegExp, string][] = [
  [/sh/g, 'š'],
  [/kh/g, 'x'],
  [/gh/g, 'ġ'],
  [/th/g, 'θ'],
  [/dh/g, 'ð'],
]
const fold = (s: string) => DIGRAPH.reduce((x, [re, to]) => x.replace(re, to), s.toLowerCase())

/** 1 light (CV), 2 heavy (CVV, CVC), 3 superheavy (CVVC, CVCC). */
export function weight(syl: string): number {
  const s = fold(syl)
  const v = s.search(/[aiu]/)
  if (v < 0) return 1
  let i = v + 1
  let long = false
  if (s[i] === s[v]) {
    long = true
    i++
  } else if (s[v] === 'a' && (s[i] === 'y' || s[i] === 'w') && !/[aiu]/.test(s[i + 1] ?? '')) {
    long = true
    i++
  }
  const coda = s.slice(i).length
  if (long) return coda >= 1 ? 3 : 2
  return coda >= 2 ? 3 : coda === 1 ? 2 : 1
}

/** Stressed syllable predicted by the MSA rule (pausal form): a superheavy final, else a heavy penult, else the
 * antepenult. Index into the syllables AFTER the article. */
export function expectedStress(syls: string[]): number {
  const n = syls.length
  if (n === 1) return 0
  const w = syls.map(weight)
  if (w[n - 1] === 3) return n - 1
  if (w[n - 2]! >= 2) return n - 2
  return n >= 3 ? n - 3 : n - 2
}

export const capsIndex = (syls: string[]): number =>
  syls.findIndex((s) => /[A-ZṢḌṬẒḤ]/.test(s) && s === s.toUpperCase())

/** Syllables of the respelling that the stress rule applies to (the article's syllable dropped). */
export function stressable(word: string, pron: string): string[] {
  const syls = pron.split('-').filter(Boolean)
  return hasArticle(word) ? syls.slice(1) : syls
}

/** Consonant skeleton of the respelling: vowels, w, y, hyphens and the CAPS dropped. */
export const skeleton = (p: string): string => fold(p).replace(/[aiuwy\- ]/g, '')

const MAP: Record<string, string> = {
  ب: 'b',
  ت: 't',
  ث: 'θ',
  ج: 'j',
  ح: 'ḥ',
  خ: 'x',
  د: 'd',
  ذ: 'ð',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'š',
  ص: 'ṣ',
  ض: 'ḍ',
  ط: 'ṭ',
  ظ: 'ẓ',
  ع: 'ʿ',
  غ: 'ġ',
  ف: 'f',
  ق: 'q',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ء: 'ʾ',
  ؤ: 'ʾ',
  ئ: 'ʾ',
  أ: 'ʾ',
  إ: 'ʾ',
}

/** Consonant skeleton of a vocalized Arabic word, folded like `skeleton`. A word-initial hamza is not written in
 * the respelling; the article's lam is dropped before a sun letter (which then carries the shadda). */
export function arSkeleton(word: string): string {
  const w = word.replace(/\u0640/g, '')
  const chars = w.split('')
  let out = ''
  let last = ''
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!
    if (ch === SHADDA) {
      out += last
      continue
    }
    if (TANWIN.test(ch)) {
      out += 'n'
      continue
    }
    if (i === 0 && (ch === 'أ' || ch === 'إ')) continue
    if (ch === 'ل' && i === 1 && hasArticle(w)) {
      const next = chars.slice(2).find((c) => ARABIC_LETTER.test(c))
      const nextHasShadda = chars.slice(2, 5).includes(SHADDA)
      if (next && SUN.has(next) && nextHasShadda) continue
    }
    const m = MAP[ch]
    if (m) {
      out += m
      last = m
    } else if (ARABIC_LETTER.test(ch)) last = '' // w, y, alif...: not in the skeleton, nor doubled
  }
  return out
}

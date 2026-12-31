// Mechanical check for the russo respelling (legend in russo.pron.ts): every `Cyrillic [pron]` pair is
// compared on (1) number of vowels = number of syllables, (2) the CAPS syllable = the stressed vowel and
// (3) the consonant skeleton (voicing and vowels ignored: reduction and devoicing are written by hand).

import { broken, pairFinder, plainText } from '../respellText'

export const CYR_VOWELS = 'аеёиоуыэюя'
const ACUTE = '\u0301'

/** `Cyrillic words [pron]` pairs in a lesson/card text (tags stripped). */
export const pairs = pairFinder("A-Za-z'", /[Ѐ-ӿ]/)

const LAT: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'o',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: '',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'c',
  ш: 'sh',
  щ: 'shsh',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'u',
  я: 'a',
}

/** Consonant skeleton: digraphs folded, voicing folded, vowels/softness/hyphens dropped, doubles collapsed. */
export function skeleton(latin: string): string {
  const s = latin
    .toLowerCase()
    .replace(/[aeiouy' -]/g, '')
    .replace(/shsh|sh|zh/g, 'X')
    .replace(/ts/g, 'T')
    .replace(/gh/g, 'k')
    .replace(/[bvgdz]/g, (c) => ({ b: 'p', v: 'f', g: 'k', d: 't', z: 's' })[c]!)
  return s.replace(/(.)\1+/g, '$1')
}

/** Spelling -> sound changes that are regular enough to apply before comparing consonants. */
const SOUND: [RegExp, string][] = [
  [/дц/g, 'ц'],
  [/(сч|зч|жч)/g, 'щ'],
  [/зж/g, 'ж'],
  [/вств/g, 'ств'],
  [/стн/g, 'сн'],
  [/здн/g, 'зн'],
  [/лнц/g, 'нц'],
  [/рдц/g, 'рц'],
  [/^что/g, 'што'],
  [/^много$/g, 'многа'],
  [/(?<=[ое])го$/g, 'во'],
  [/^сегодня$/g, 'севодня'],
]

export const stripAcute = (w: string): string =>
  w
    .normalize('NFD')
    .replace(/\u0301/g, '')
    .normalize('NFC')

export function cyrSkeleton(word: string): string {
  let w = stripAcute(word).toLowerCase()
  for (const [re, to] of SOUND) w = w.replace(re, to)
  return skeleton(
    Array.from(w)
      .map((c) => LAT[c] ?? '')
      .join(''),
  )
}

/** Index of the stressed vowel (0-based among vowels) of a Cyrillic word; -1 if unmarked. */
export function cyrStressIndex(word: string): number {
  const w = word.normalize('NFC')
  let n = -1
  for (let i = 0; i < w.length; i++) {
    const c = w[i]!
    if (CYR_VOWELS.includes(c.toLowerCase())) {
      n++
      if (w[i + 1] === ACUTE || c.toLowerCase() === 'ё') return n
    }
  }
  return -1
}

export const cyrVowelCount = (word: string): number =>
  Array.from(word.normalize('NFC').toLowerCase()).filter((c) => CYR_VOWELS.includes(c)).length

/** Index of the CAPS syllable inside one word's respelling, or -1. */
export function stressIndex(pron: string): number {
  return pron
    .split('-')
    .filter((s) => /[aeiouyAEIOUY]/.test(s))
    .findIndex((s) => /[A-Z]/.test(s) && s === s.toUpperCase())
}

export const pronSyllables = (pron: string): number => pron.split('-').filter((s) => /[aeiouyAEIOUY]/.test(s)).length

/** Cyrillic words whose stress mark is missing (two vowels or more) or should not be there (one vowel). */
export function badMarks(html: string): string[] {
  const text = plainText(html)
  const out: string[] = []
  for (const m of text.matchAll(/(?:[Ѐ-ӿ]|\u0301)+/g)) {
    const w = m[0]
    // affixes and endings such as "-ешь", "-а́", "про-" are not words
    if (text[m.index - 1] === '-' || text[m.index + w.length] === '-') continue
    const n = cyrVowelCount(w)
    if (n >= 2 ? cyrStressIndex(w) < 0 : n === 1 && w.includes(ACUTE)) out.push(w)
  }
  return out
}

/** Words whose sound is not the letter-by-letter one, beyond what SOUND covers. */
const IRREGULAR = new Set(['что', 'чтобы', 'конечно', 'дорого', 'много', 'немного', 'строго', 'шестьсот'])

/** The legend's rules (pron.ts) that the respelling of one word breaks. */
export function wordProblems(word: string, pron: string): string[] {
  const x = stripAcute(word).toLowerCase()
  const p = pron.toLowerCase()
  const syls = pron.split('-')
  const vowels = cyrVowelCount(word)
  return broken({
    'as many syllables as vowels': pronSyllables(pron) === vowels,
    'the stress where the mark is': vowels < 2 || stressIndex(pron) === cyrStressIndex(word),
    'one syllable in capitals': vowels < 2 || syls.filter((s) => /[A-Z]/.test(s) && s === s.toUpperCase()).length === 1,
    'the same consonants': IRREGULAR.has(x) || skeleton(pron) === cyrSkeleton(word),
    'y, not i, after zh sh ts': !/(zh|sh|ts)i/.test(p.replace(/shsh/g, 'SS')),
    // a final unstressed -ча/-ща is a schwa written c+ia (ты́сяча [TY-si-cia]); only earlier syllables reduce to ci
    'unstressed ча/ща as ci/shshi': !syls
      .slice(0, -1)
      .some((s) => s === s.toLowerCase() && /^(cia|cio|ciu|shsha|shshu)/.test(s)),
    // пью, пьёшь...: PIU, PIOSH (no apostrophe); after ч ш щ ж the soft sign changes nothing (ночью [NO-ciu])
    "ь + vowel as '-i": /^пь[ёюеи]/.test(x) || !/ь[аеёиоуыэюя]/.test(x.replace(/[чшщж]ь/g, 'X')) || /'-i/.test(p),
    'ъ + vowel as -i': !/ъ[аеёиоуыэюя]/.test(x) || /-i[aeou]/.test(p),
    '-ться / -тся as tsa': !/т(ь)?ся$/.test(x) || p.endsWith('tsa'),
    'final voiced consonant devoiced':
      x.length < 3 || !/[бвгдзж]$/.test(x) || !/(b|v|g|d|z|zh)$/.test(p.replace(/'$/, '')),
    'в devoiced before a voiceless consonant': !/^в[кптфхцчшщс]/.test(x) || x.length <= 2 || p.startsWith('f'),
  })
}

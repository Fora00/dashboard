// The German respelling rules (legend: PRON_FULL in ./pron.ts), checked on any `[pron]` and on `word [pron]` pairs.
import { broken, plainText, type Pair } from '../respellText'

/** Whether a [ ] holds a transcription: respelling letters only (Italian prose in [ ] never has "-", ":" or "ë"). */
export const looksLikePron = (p: string): boolean =>
  /[-:ë]|^[A-ZÄÖÜÇ]{2,}$/.test(p) && /^[A-Za-zÄÖÜÉÈäöüëçéèßʼ:\-–\s,.?!'()/…]+$/.test(p)

/** `word [pron]` pairs: the pron's N words are matched with the N words before the bracket (tags stripped). */
export function pairs(html: string): Pair[] {
  const out: Pair[] = []
  for (const m of plainText(html).matchAll(/(?:^|\s)((?:\S+\s+){0,14}?\S+)\s*\[([^\][]{2,120})\]/g)) {
    const pron = m[2]!.trim()
    if (!looksLikePron(pron)) continue
    const n = pron.split(/\s+/).length
    const words = m[1]!.split(/\s+/).slice(-n)
    out.push({ word: words.join(' ').replace(/[«»"(),.?!;:]/g, ''), pron })
  }
  return out
}

/** The legend's rules that a respelling breaks, whatever its word. */
export function problems(pron: string): string[] {
  const tokens = pron.split(/\s+/).map((t) => t.replace(/[,.?!)]+$/, ''))
  return broken({
    'no lowercase é è à (stressed É: È:, unstressed e:)': !/[éèà]/.test(pron),
    'long e as É: or È:, never E:': !/(^|[^ÉÈ])E:/.test(pron),
    'the stressed syllable all in capitals': !pron
      .split(/[-\s]/)
      .some((s) => /[A-ZÄÖÜÉÈ]/.test(s) && /[a-zçäöü]/.test(s.replace(/ë/g, ''))),
    'consonant j as J, never I + vowel': !/(^|[-\s(])I[AEOUÜ]/.test(pron),
    'final -er as a': !tokens.some((t) => /-[bdfgklmnprstvz]er$/.test(t)),
    'ss only between vowels': !tokens.some((t) => /ss(?![aeiouäöüëéèAEIOUÄÖÜÉÈ]|-[aeiouäöüëéèAEIOUÄÖÜÉÈ])/i.test(t)),
    'Januar, Februar, sechzehn as in the legend': !/ZEÇ-tsé|JA-nu-ar(?!:)|FÉ:-bru-ar(?!:)/.test(pron),
  })
}

/** Words where the g after n is really pronounced (n and g in two parts of the word). */
const N_G = /(^|\s)(an|ein|aus|ab|hin|un|zu|auf|um|durch|mit)-?ge|ngang|ENG-?g/i

/** The rules that need the word next to its respelling. */
export function pairProblems({ word, pron }: Pair): string[] {
  const words = word.split(/\s+/)
  const prons = pron.split(/\s+/)
  return broken({
    'ng never split':
      !/ng/i.test(word) ||
      N_G.test(word) ||
      !(
        /[nN]-[gG]/.test(pron) ||
        /(^|-)[nN][gG](ë|a|ën)(-|\s|$)/.test(pron) ||
        /-[nN][gG]\w*/.test(pron.replace(/-ng(?=\W|$)/g, ''))
      ),
    'È: only for ä': words.length !== prons.length || !prons.some((p, i) => /È:/.test(p) && !/[äÄ]/.test(words[i]!)),
  })
}

import { describe, expect, it } from 'vitest'
import { words as esWords } from '../courses/spagnolo/words'
import { words as frWords } from '../courses/francese/words'
import { words as deWords } from '../courses/tedesco/words'
import { words as ruWords } from '../courses/russo/words'
import { vsec as esVsec } from '../courses/spagnolo/pron'
import { vsec as deVsec } from '../courses/tedesco/pron'
import { vsec as ruVsec } from '../courses/russo/pron'
import { vsecW as deVsecW } from '../courses/tedesco/vsecw'
import { vsecW as ruVsecW } from '../courses/russo/vsecw'
import { tableRow, vsecWFor } from '../courses/vocabTable'
import { FALLBACK_THEME, loadAllThemes, loadedWord, themeMetas, visibleThemes, wordLoaders } from './index'
import { groupThemes, mergeWords, wordLangs } from './merge'
import { knownIn, themeCount, vocabDeck, vocabItemId, VOCAB_COURSE_ID, VOCAB_MODULE_ID, wordKnown } from './progress'
import { dueItems, sourcesOf } from '../engine/review'
import type { LearningCard } from '../../../lib/db'
import { LANGS, type Lang, type VocabWord, type WordEntry } from './types'
import { normalize, posMatches, searchThemes, wordMatches } from './search'
import { problems as esProblems, spelledOut } from '../courses/spagnolo/respell'
import { problems as frProblems, stressedLast } from '../courses/francese/respell'
import { pairProblems as dePairProblems, problems as deProblems } from '../courses/tedesco/respell'
import { badMarks, wordProblems as ruProblems } from '../courses/russo/respell'

// The four words files, imported statically here (the app loads them lazily through ./index.ts).
const LISTS: Record<Lang, WordEntry[]> = { es: esWords, fr: frWords, de: deWords, ru: ruWords }
const THEMES = groupThemes(themeMetas, mergeWords(LISTS), FALLBACK_THEME)
const theme = (id: string) => THEMES.find((t) => t.id === id)!
const cibo = theme('cibo-bevande')

/** Every entry of every language. */
const entries = LANGS.flatMap((l) => LISTS[l].map((e) => ({ l, e, tag: `${e.id}.${l}` })))
/** Every entry with its respelling, plus the plural pair when present. */
const prons = entries.flatMap(({ l, e, tag }) => {
  const out = [{ id: tag, l, w: e.w, pron: e.pron, pos: e.pos }]
  if (e.pl && e.plPron) out.push({ id: `${tag} pl`, l, w: e.pl, pron: e.plPron, pos: e.pos })
  return out
})
/** Alternatives "a / b" split into parallel pieces. */
const alts = (s: string) => s.split(' / ')

describe('words files', () => {
  it('has kebab-case ids unique per language, short enough for learning_cards.item_id', () => {
    for (const l of LANGS) {
      const ids = LISTS[l].map((e) => e.id)
      const dup = ids.filter((id, i) => ids.indexOf(id) !== i)
      expect(dup, l).toEqual([])
      for (const id of ids) {
        expect(id, id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
        expect(vocabItemId(id, l).length).toBeLessThanOrEqual(60)
      }
    }
    for (const t of themeMetas) expect(t.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('references only existing themes, and one id keeps one theme and one part of speech in every language', () => {
    const themeIds = new Set(themeMetas.map((t) => t.id))
    const first = new Map<string, WordEntry>()
    for (const { e, tag } of entries) {
      expect(themeIds.has(e.theme), `${tag}: theme ${e.theme}`).toBe(true)
      const f = first.get(e.id)
      if (!f) first.set(e.id, e)
      else {
        // Progress rows are keyed by theme: a split theme would split the marks.
        expect(e.theme, `${tag} theme`).toBe(f.theme)
        expect(e.pos, `${tag} pos`).toBe(f.pos)
      }
    }
  })

  it('keeps the ids of the original themes in every language (progress rows on the devices depend on them)', () => {
    // The 81 words of the two themes before the move to words.ts (2026-11-15), in order.
    const ORIGINAL: Record<string, string> = {
      'persone-famiglia':
        'famiglia genitori padre madre papa mamma figlio figlia fratello sorella nonno nonna nipote-nonni-m ' +
        'nipote-nonni-f zio zia cugino cugina marito moglie bambino ragazzo ragazza uomo donna persona amico amica ' +
        'vicino-di-casa nome cognome eta sposato giovane anziano alto basso abitare chiamarsi conoscere',
      'cibo-bevande':
        'cibo bevanda pane acqua latte caffe te vino birra succo carne pesce pollo uovo formaggio burro riso pasta ' +
        'frutta verdura mela arancia banana patata pomodoro insalata zuppa zucchero sale dolce torta colazione ' +
        'pranzo cena mangiare bere cucinare avere-fame avere-sete buono conto',
    }
    for (const [themeId, ids] of Object.entries(ORIGINAL)) {
      const list = ids.split(' ')
      expect(
        theme(themeId)
          .words.map((w) => w.id)
          .slice(0, list.length),
        themeId,
      ).toEqual(list)
      for (const id of list)
        for (const l of LANGS) expect(LISTS[l].find((e) => e.id === id)?.theme, `${id}.${l}`).toBe(themeId)
    }
  })

  it('gives every noun a gender unless it is plural-only, never both; pairs pl with plPron', () => {
    for (const { e, tag } of entries) {
      if (e.pos === 'n') expect(e.g !== undefined || e.plOnly === true, tag).toBe(true)
      expect(e.g !== undefined && e.plOnly, tag).not.toBe(true)
      expect(e.pl === undefined, `${tag} pl/plPron`).toBe(e.plPron === undefined)
    }
  })

  it('has the same number of "/" alternatives in w and pron', () => {
    for (const p of prons) expect(alts(p.pron).length, `${p.id}: ${p.w} [${p.pron}]`).toBe(alts(p.w).length)
  })

  it('has exIt exactly when the entry has an example', () => {
    for (const { e, tag } of entries) expect(Boolean(e.exIt), `${tag} exIt`).toBe(Boolean(e.ex))
  })

  it('carries an article on es/fr/de nouns (vocab form; the course-table form may drop it)', () => {
    const art: Partial<Record<Lang, RegExp>> = {
      es: /^(el|la|los|las) /,
      fr: /^(le|la|les) |^l'/,
      de: /^(der|die|das) /,
    }
    for (const { l, e, tag } of entries) if (e.pos === 'n' && art[l]) expect(e.w, tag).toMatch(art[l])
  })

  it('writes every respelling with at least one stressed (CAPS) syllable and no brackets', () => {
    // Unstressed one-syllable function words (que, si) stay lowercase, as in the courses.
    const clitic = (p: { pos?: string; pron: string }) => p.pos === 'x' && /^[^\s-]+$/.test(p.pron)
    for (const p of prons)
      for (const a of alts(p.pron)) {
        if (clitic(p) && a === a.toLowerCase()) continue
        expect(/[A-ZÄÖÜÉÈÒÕÃẼ]{2,}|(^|[-\s])[A-ZÄÖÜÉÈÒÕÃẼ](?=[-\s:']|$)/.test(a), `${p.id}: [${p.pron}]`).toBe(true)
        expect(/[[\]]/.test(a), `${p.id}`).toBe(false)
      }
  })
})

describe('vocabulary merge', () => {
  const e = (l: string, id: string, extra: Partial<WordEntry> = {}): WordEntry => ({
    id,
    it: `${id}-${l}`,
    pos: 'n',
    theme: 'cibo-bevande',
    w: `${l} ${id}`,
    pron: 'X',
    g: 'm',
    ...extra,
  })
  it('merges by id in es, fr, de, ru order; the headword is the first available it; gaps stay undefined', () => {
    const ws = mergeWords({ de: [e('de', 'b'), e('de', 'a')], fr: [e('fr', 'a', { itNote: 'n' })] })
    expect(ws.map((w) => w.id)).toEqual(['a', 'b'])
    expect(ws[0]!.it).toBe('a-fr')
    expect(ws[0]!.note).toBe('n')
    expect(ws[0]!.es).toBeUndefined()
    expect(ws[0]!.de?.w).toBe('de a')
    expect(wordLangs(ws[1]!, LANGS)).toEqual(['de'])
  })
  it('shares exIt only when every example has the same Italian', () => {
    const same = mergeWords({ es: [e('es', 'a', { ex: 'x', exIt: 'I' })], ru: [e('ru', 'a', { ex: 'y', exIt: 'I' })] })
    expect(same[0]!.exIt).toBe('I')
    const diff = mergeWords({ es: [e('es', 'a', { ex: 'x', exIt: 'I' })], ru: [e('ru', 'a', { ex: 'y', exIt: 'J' })] })
    expect(diff[0]!.exIt).toBeUndefined()
  })
  it('puts words with an unknown theme in the fallback; the fallback is hidden while empty', () => {
    const ws = mergeWords({ es: [e('es', 'a', { theme: 'nope' }), e('es', 'b')] })
    const ts = groupThemes(themeMetas, ws, FALLBACK_THEME)
    expect(ts.find((t) => t.id === FALLBACK_THEME)!.words.map((w) => w.id)).toEqual(['a'])
    expect(visibleThemes(THEMES).some((t) => t.id === FALLBACK_THEME)).toBe(THEMES.at(-1)!.words.length > 0)
  })
  it('loads the four words chunks into the same themes', async () => {
    for (const l of LANGS) expect(await wordLoaders[l]()).toBe(LISTS[l])
    const loaded = await loadAllThemes()
    expect(loaded.map((t) => [t.id, t.words.length])).toEqual(THEMES.map((t) => [t.id, t.words.length]))
  })
})

describe('course tables from words.ts (vsecW)', () => {
  it('renders the same HTML as vsec for the vocab form', () => {
    const ids = ['fratello', 'pane', 'acqua']
    const rows = (l: Lang) => ids.map((id) => tableRow(LISTS[l].find((x) => x.id === id)!))
    expect(deVsecW('Test', ids)).toBe(deVsec('Test', rows('de')))
    expect(ruVsecW('Test', ids)).toBe(ruVsec('Test', rows('ru')))
    const fr = LISTS.de.find((x) => x.id === 'fratello')!
    expect(deVsecW('T', ['fratello'])).toBe(deVsec('T', [[fr.w, fr.pron, fr.it]]))
  })
  it('uses the table form t (article dropped, combined forms, course gloss) to stay byte-identical', () => {
    const sample: WordEntry[] = [
      {
        id: 'soggiorno',
        it: 'soggiorno',
        pos: 'n',
        theme: 'dai-corsi',
        w: 'el salón',
        pron: 'el sa-LON',
        g: 'm',
        t: { pron: 'sa-LON' },
      },
      {
        id: 'genitori',
        it: 'genitori',
        pos: 'n',
        theme: 'persone-famiglia',
        w: 'los padres',
        pron: 'los PA-dres',
        plOnly: true,
        t: { pron: 'PA-dres', it: 'i genitori (parenti = los parientes)' },
      },
    ]
    const vsecW = vsecWFor('Spagnolo', sample)
    expect(vsecW('Casa', ['soggiorno', 'genitori'])).toBe(
      esVsec('Casa', [
        ['el salón', 'sa-LON', 'soggiorno'],
        ['los padres', 'PA-dres', 'i genitori (parenti = los parientes)'],
      ]),
    )
    const de = vsecWFor('Tedesco', [
      {
        id: 'panino',
        it: 'panino',
        pos: 'n',
        theme: 'dai-corsi',
        w: 'das Brötchen',
        pron: 'das BRÖT-çën',
        g: 'n',
        t: { w: 'Brötchen – Semmel – Weggli', pron: 'BRÖT-çën – ZE-mël – VE-gli' },
      },
    ])
    expect(de('Cibo e cucina', ['panino'])).toBe(
      deVsec('Cibo e cucina', [['Brötchen – Semmel – Weggli', 'BRÖT-çën – ZE-mël – VE-gli', 'panino']]),
    )
  })
  it('renders an id[] group as one row joined with ", "', () => {
    const w = vsecWFor('Tedesco', [
      { id: 'zero', it: '0', pos: 'x', theme: 'numeri', w: 'null', pron: 'NUL' },
      { id: 'uno', it: '1', pos: 'x', theme: 'numeri', w: 'eins', pron: 'AINS', t: { it: 'uno' } },
    ])
    expect(w('N', [['zero', 'uno']])).toBe(deVsec('N', [['null, eins', 'NUL, AINS', '0, uno']]))
    expect(() => w('N', [['zero', 'nope']])).toThrow(/nope/)
  })
})

// The rules are the courses' own (courses/<lang>/respell.ts): here they run on the words files.
describe('respellings follow the legend of their language', () => {
  /** `check(w, pron)` on every entry and plural, one "/" alternative at a time. */
  const each = (l: Lang, check: (w: string, pron: string) => string[]) => {
    for (const p of prons.filter((x) => x.l === l))
      alts(p.w).forEach((w, i) => {
        const pron = alts(p.pron)[i]!
        expect.soft(check(w, pron), `${p.id}: ${w} [${pron}]`).toEqual([])
      })
  }

  it('russian, word by word', () => {
    each('ru', (w, pron) => {
      const ws = w.split(/\s+/)
      const ps = pron.split(/\s+/)
      return ws.length === ps.length ? ws.flatMap((x, i) => ruProblems(x, ps[i]!)) : ['as many words']
    })
  })
  it('Cyrillic words carry their stress mark, in the notes of every language too', () => {
    for (const { l, e, tag } of entries)
      for (const s of l === 'ru' ? [e.w, e.pl, e.ex, e.note, e.itNote] : [e.note, e.itNote])
        expect.soft(badMarks(s ?? ''), tag).toEqual([])
  })
  it('spanish, letter by letter', () => {
    each('es', (word, pron) => [...esProblems({ word, pron }), ...(spelledOut(word, pron) ? [] : ['spelled out'])])
  })
  it('french, stressed on the last syllable', () => {
    each('fr', (_, pron) => [...frProblems(pron), ...(stressedLast(pron) ? [] : ['stress on the last syllable'])])
  })
  it('german', () => {
    each('de', (word, pron) => [...deProblems(pron), ...dePairProblems({ word, pron })])
  })
})

describe('vocabulary progress', () => {
  const rows = (ids: string[]): LearningCard[] =>
    ids.map((itemId) => ({
      id: `${VOCAB_COURSE_ID}:${VOCAB_MODULE_ID}:${itemId}`,
      courseId: VOCAB_COURSE_ID,
      moduleId: VOCAB_MODULE_ID,
      itemId,
      updatedAt: 1,
    }))
  it('reads the known words; course cards are ignored', () => {
    const course = { id: 'x:m:pane.es', courseId: 'x', moduleId: 'm', itemId: 'pane.es', updatedAt: 1 }
    const k = knownIn([...rows(['pane.es', 'padre.es']), course])
    expect([...k].sort()).toEqual(['padre.es', 'pane.es'])
  })
  it('the fixed moduleId can never be a theme id', () => {
    expect(VOCAB_MODULE_ID).not.toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(themeMetas.some((m) => m.id === VOCAB_MODULE_ID)).toBe(false)
  })
  const word0 = cibo.words[0]!
  it('a word is known only in every chosen language; the deck skips known words', () => {
    const k = knownIn(rows(['cibo.es', 'cibo.fr', 'bevanda.es']))
    expect(word0.id).toBe('cibo')
    expect(wordKnown(k, word0, ['es', 'fr'])).toBe(true)
    expect(wordKnown(k, word0, ['es', 'de'])).toBe(false)
    const deck = vocabDeck(cibo.words, k, ['es', 'fr'])
    expect(deck[0]).toBe(1)
    expect(deck.length).toBe(cibo.words.length - 1)
    expect(vocabDeck(cibo.words, k, [])).toEqual([])
  })
  it('counts known pairs over the theme words × languages, ignoring other themes and stale rows', () => {
    const k = knownIn(rows(['cibo.es', 'cibo.fr', 'gone.es', 'padre.es']))
    expect(themeCount(cibo.words, k, ['es', 'de'])).toEqual({ done: 1, total: cibo.words.length * 2 })
  })
  it('skips the languages a word is missing in (count, known, deck)', () => {
    const { de: _de, ...partial } = word0
    void _de
    const ws: VocabWord[] = [partial, cibo.words[1]!]
    const k = knownIn(rows(['cibo.es']))
    expect(themeCount(ws, k, ['es', 'de'])).toEqual({ done: 1, total: 3 })
    expect(wordKnown(k, partial, ['es', 'de'])).toBe(true)
    expect(vocabDeck(ws, k, ['es', 'de'])).toEqual([1])
  })
  it('Ripasso finds a word by its id, whatever theme it is in now', async () => {
    const { due } = dueItems(sourcesOf(rows(['pane.es']), [], []), [], '2026-12-31')
    expect(due.map((i) => [i.moduleId, i.itemId])).toEqual([[VOCAB_MODULE_ID, 'pane.es']])
    await loadAllThemes()
    expect(loadedWord('pane')?.theme.id).toBe('cibo-bevande')
  })
})

describe('vocabulary search', () => {
  const byId = (id: string): VocabWord => THEMES.flatMap((t) => t.words).find((w) => w.id === id)!
  it('normalizes case, accents, the Russian stress mark and apostrophes', () => {
    expect(normalize('  Caffè ')).toBe('caffe')
    expect(normalize('молоко\u0301')).toBe('молоко')
    expect(normalize('счёт')).toBe('счет')
    expect(normalize('l’eau')).toBe(normalize("l'eau"))
  })
  it('matches the Italian headword and w of the chosen languages only', () => {
    const caffe = byId('caffe')
    expect(wordMatches(caffe, 'CAFFE', [])).toBe(true)
    expect(wordMatches(caffe, 'kaffee', ['de'])).toBe(true)
    expect(wordMatches(caffe, 'kaffee', ['es', 'fr'])).toBe(false)
    expect(wordMatches(byId('conto'), 'счет', ['ru'])).toBe(true)
  })
  it('searches across themes with the part-of-speech filter; an empty query finds nothing', () => {
    expect(searchThemes(THEMES, '   ', LANGS, 'all')).toEqual([])
    const hits = searchThemes(THEMES, 'der mann', ['de'], 'all')
    expect(hits.map((h) => h.word.id)).toEqual(['marito', 'uomo'])
    expect(hits.every((h) => h.theme.id === 'persone-famiglia')).toBe(true)
    expect(searchThemes(THEMES, 'are', [], 'v').every((h) => h.word.pos === 'v')).toBe(true)
    expect(posMatches(byId('pane'), 'v')).toBe(false)
  })
})

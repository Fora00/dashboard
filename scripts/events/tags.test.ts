import { describe, expect, it } from 'vitest'
import {
  classify,
  cycleOf,
  dropRule,
  isAdjacent,
  finishTags,
  formatTags,
  isKids,
  matchCategories,
  sortTags,
} from './tags.ts'

describe('matchCategories (keyword compilation: stems, accents, word boundaries)', () => {
  it('a trailing * matches word continuations', () => {
    expect(matchCategories('Laboratorio di fumetti')).toContain('nerd')
    expect(matchCategories('Mostra di fumetto')).toContain('nerd')
  })

  it("'comicità' must NOT match the comic keyword (regression 2026-09-29)", () => {
    expect(matchCategories('Serata di comicità con Zelig')).not.toContain('nerd')
    expect(matchCategories('Comic con artisti internazionali')).toContain('nerd')
  })

  it('keywords are whole words: no substring hits', () => {
    // "esport" is a keyword, "esportazione" must not match it.
    expect(matchCategories('Corso sull esportazione di vino')).not.toContain('nerd')
    expect(matchCategories('Torneo di esport')).toContain('nerd')
  })

  it('accents and punctuation are ignored', () => {
    expect(matchCategories('GIOCHI DI SOCIETÀ!')).toContain('boardgames')
    expect(matchCategories('Serata-giochi')).toContain('boardgames')
  })

  it('no text, no match', () => {
    expect(matchCategories(null, undefined, '')).toEqual([])
  })
})

describe('matchCategories: real titles that used to land in other', () => {
  it.each([
    ['creative', 'Nodi sotto l’albero di Natale — Creazioni uniche in macramè'],
    ['creative', 'Arte del puntinismo con colori acrilici'],
    ['creative', 'Parole in viaggio — laboratorio di scrittura autobiografica'],
    ['talks', 'Bookclub Romance Feltrinelli'],
    ['talks', 'Salotto Letterario del Lunedì'],
    ['talks', 'Rassegna letteraria "Se una notte d\'inverno un lettore"'],
    ['talks', 'Vittimologia, psicopedagogia e salutogenesi nella prevenzione: Webinar'],
  ])('%s: %s', (cat, title) => {
    expect(matchCategories(title)).toContain(cat)
  })
  it('a concert at a web cafe is not a talk', () => {
    expect(matchCategories('Concerto al Web Cafe')).not.toContain('talks')
  })
})

describe('isKids', () => {
  it('kids words in the title', () => {
    expect(isKids('Letture animate per bambini', null, null)).toBe(true)
    expect(isKids('Teatro ragazzi: Pinocchio', null, null)).toBe(true)
    expect(isKids('Burattini in piazza', null, null)).toBe(true)
  })

  it('a child age range, but not "years ago" or an adult-sounding age', () => {
    expect(isKids('Laboratorio 6-10 anni', null, null)).toBe(true)
    expect(isKids('Laboratorio dai 3 ai 6 anni', null, null)).toBe(true)
    expect(isKids('La città di 5-10 anni fa', null, null)).toBe(false)
    expect(isKids('Corso da 10 anni di esperienza', null, null)).toBe(false)
  })

  it('an adults marker vetoes', () => {
    expect(isKids('Yoga per adulti e bambini', null, null)).toBe(false)
    expect(isKids('Laboratorio creativo', null, 'Per bambini dai 5 anni. Anche per adulti.')).toBe(false)
  })

  it('the source typology counts', () => {
    expect(isKids('Sonoma', 'Teatro ragazzi', null)).toBe(true)
  })

  it('kids phrases count in the first sentence of the summary only', () => {
    expect(isKids('Sagra di paese', null, 'Letture per bambini e bambine. Poi musica e vino.')).toBe(true)
    expect(isKids('Sagra di paese', null, 'Musica, vino e stand. Intrattenimento per bambini.')).toBe(false)
  })

  it('the long description never makes an event kids', () => {
    expect(isKids('Stagione teatrale', null, 'Il cartellone.', 'Domenica spettacolo per bambini e bambine.')).toBe(
      false,
    )
  })

  it('words deliberately absent from the rules stay adult (false positives seen)', () => {
    expect(isKids("Ricordi d'infanzia", null, null)).toBe(false)
    expect(isKids('Frati minori in concerto', null, null)).toBe(false)
  })
})

describe('classify', () => {
  it('a source hint wins', () => {
    expect(classify('exhibitions', 'other', { title: 'Serata giochi da tavolo' }).category).toBe('exhibitions')
  })

  it('a non-other adapter default wins over keywords', () => {
    expect(classify(undefined, 'boardgames', { title: 'Concerto' }).category).toBe('boardgames')
  })

  it('keywords decide when the adapter default is other', () => {
    const r = classify(undefined, 'other', { title: 'Serata giochi da tavolo' })
    expect(r.category).toBe('boardgames')
    expect(r.tags).toContain('boardgames')
  })

  it('falls back to other with the other tag', () => {
    const r = classify(undefined, 'other', { title: 'Assemblea condominiale' })
    expect(r.category).toBe('other')
    expect(r.tags).toContain('other')
  })

  it('a kids event is tagged kids and never creative', () => {
    const r = classify(undefined, 'other', {
      title: 'Laboratorio creativo per bambini',
      summary: 'Per bambini dai 5 anni',
    })
    expect(r.tags).toContain('kids')
    expect(r.tags).not.toContain('creative')
    expect(r.category).not.toBe('creative')
  })

  it('title keywords beat a broad typology', () => {
    const r = classify(undefined, 'other', { title: 'Serata giochi da tavolo', tagText: 'Teatro' })
    expect(r.category).toBe('boardgames')
  })

  it('"fantasy" in a concert summary is not nerd or adjacent; in the title it still is', () => {
    const r = classify(undefined, 'concerts', {
      title: 'Concerto di musiche da film',
      summary: 'Colonne sonore fantasy e di fantascienza',
    })
    expect(r.category).toBe('concerts')
    expect(r.tags).not.toContain('nerd')
    expect(r.tags).not.toContain('adjacent')
    expect(classify(undefined, 'other', { title: 'Serata fantasy', summary: '' }).tags).toContain('nerd')
  })

  it('opera titled as such is theatre even from a music source', () => {
    expect(classify(undefined, 'concerts', { title: 'Progetto Opera', summary: '' }).category).toBe('theatre')
    expect(classify(undefined, 'concerts', { title: 'Concerto di Natale', summary: '' }).category).toBe('concerts')
  })

  it('family Halloween at the castle is kids; chamber concerts by trainees are not', () => {
    expect(
      classify(undefined, 'other', {
        title: 'Halloween al Castello',
        summary: 'Una serata di Halloween per famiglie al castello di Bondone',
      }).tags,
    ).toContain('kids')
    expect(
      classify(undefined, 'concerts', {
        title: 'Apprendista Musicista incontra l’Europa!',
        summary: 'Due giovani violiniste dell’Accademia di Musica di Zagabria presentano il risultato del traineeship',
      }).tags,
    ).not.toContain('kids')
  })
})

describe('formatTags', () => {
  it('none for a kids event via classify', () => {
    const r = classify(undefined, 'other', { title: 'Serata giochi da tavolo per bambini' })
    expect(r.tags).toContain('kids')
    expect(r.tags.filter((t) => t === 'social-friend' || t === 'solo-ok')).toEqual([])
  })

  it('board games are social and fine to attend alone', () => {
    const tags = formatTags({ title: 'Serata giochi da tavolo' }, 'boardgames', ['boardgames'])
    expect(tags).toContain('social-friend')
    expect(tags).toContain('solo-ok')
  })

  it('an exhibition is solo-ok without being social', () => {
    const tags = formatTags({ title: 'Mostra di pittura' }, 'exhibitions', ['exhibitions'])
    expect(tags).toContain('solo-ok')
    expect(tags).not.toContain('social-friend')
  })
})

describe('dropRule', () => {
  it('no title (Open Data Hub "...")', () => {
    expect(dropRule({ title: '...' }, 'other')).toBe('no-title')
    expect(dropRule({ title: '   ' }, 'other')).toBe('no-title')
  })

  it('professional training', () => {
    expect(dropRule({ title: 'Corso di aggiornamento per docenti' }, 'talks')).toBe('professional-training')
    expect(dropRule({ title: 'Sicurezza sul lavoro: corso base' }, 'other')).toBe('professional-training')
  })

  it('civic notices, but parades stay', () => {
    expect(dropRule({ title: 'Convocazione consiglio circoscrizione' }, 'other')).toBe('civic-notice')
    expect(dropRule({ title: 'Consiglio comunale: sfilata dei costumi' }, 'other')).toBeNull()
  })

  it('spectator sport is dropped only in other/outdoor/festivals', () => {
    expect(dropRule({ title: 'Campionato italiano di canottaggio' }, 'outdoor')).toBe('spectator-sport')
    expect(dropRule({ title: 'Campionato di scacchi' }, 'boardgames')).toBeNull()
  })

  it('sport you take part in stays', () => {
    expect(dropRule({ title: 'Gara di corsa non competitiva' }, 'outdoor')).toBeNull()
    expect(dropRule({ title: 'Camminata della gara', summary: 'camminata aperta a tutti' }, 'outdoor')).toBeNull()
  })

  it('an ordinary event is kept', () => {
    expect(dropRule({ title: 'Concerto di Natale' }, 'concerts')).toBeNull()
  })
})

describe('finishTags / sortTags', () => {
  it('puts the primary first and follows category priority', () => {
    expect(finishTags('theatre', ['concerts', 'boardgames'], false)).toEqual(['boardgames', 'theatre', 'concerts'])
  })

  it('other only survives as the primary category', () => {
    expect(finishTags('theatre', ['other'], false)).toEqual(['theatre'])
    expect(finishTags('other', [], false)).toEqual(['other'])
  })

  it('kids removes creative and format tags and is appended last', () => {
    expect(finishTags('theatre', ['creative', 'social-friend', 'solo-ok'], true)).toEqual(['theatre', 'kids'])
  })

  it('sortTags dedups and puts kids/format tags after categories', () => {
    expect(sortTags(['solo-ok', 'kids', 'theatre', 'theatre', 'boardgames'])).toEqual([
      'boardgames',
      'theatre',
      'kids',
      'solo-ok',
    ])
  })
})

describe('course-wellness drop (other only)', () => {
  it('drops courses, wellness and language groups nothing else claimed', () => {
    for (const title of [
      'Corso di Yoga',
      'Serate a tema nella sauna',
      'Sprachen Café',
      'Campane tibetane nella grotta salina',
    ]) {
      expect(dropRule({ title }, 'other')).toBe('course-wellness')
    }
  })
  it('keeps a craft course (creative) and ordinary events', () => {
    expect(dropRule({ title: 'Corso di ceramica' }, 'creative')).toBeNull()
    expect(dropRule({ title: 'Escape Room - La Lacrima dell’ultimo atto' }, 'other')).toBeNull()
  })
  it('classifies chess, burraco, pub quiz and tours', () => {
    expect(classify(undefined, 'other', { title: 'Gruppo scacchi' }).category).toBe('boardgames')
    expect(classify(undefined, 'other', { title: 'PubQuiz' }).category).toBe('boardgames')
    expect(classify(undefined, 'other', { title: 'Herbert Pixner Projekt - Tour 2026' }).category).toBe('concerts')
  })
})

describe('adjacent interests', () => {
  it('tags exhibitions and talks on photography, architecture, tech, nerd culture', () => {
    expect(classify(undefined, 'other', { title: 'Mostra fotografica di Franco Rubini' }).tags).toContain('adjacent')
    expect(classify(undefined, 'other', { title: 'Mostra di architettura "Ipostudio"' }).tags).toContain('adjacent')
    expect(classify(undefined, 'other', { title: 'Star Wars fra musica e scienza' }).tags).toContain('adjacent')
    expect(classify(undefined, 'other', { title: 'Mostra di libri antichi' }).tags).toContain('adjacent')
    expect(classify(undefined, 'other', { title: 'Fiera del libro di Trento' }).tags).toContain('adjacent')
    expect(isAdjacent('exhibitions', { title: 'Libri e sicurezza - mostra bibliografica' })).toBe(true)
    expect(isAdjacent('festivals', { title: 'Manifestazione "Libri castagne e altre magagne"' })).toBe(true)
    expect(isAdjacent('talks', { title: 'Presentazione del libro "Nimm Abschied"' })).toBe(false)
    expect(isAdjacent('talks', { title: 'Gruppo di lettura' })).toBe(false)
  })
  it('leaves core categories, plain exhibitions and kids events without it', () => {
    expect(isAdjacent('nerd', { title: 'Fumetti in piazza' })).toBe(false)
    expect(classify(undefined, 'other', { title: 'Mostra di pittura del Seicento' }).tags).not.toContain('adjacent')
    expect(classify(undefined, 'other', { title: 'Laboratorio di fotografia per bambini' }).tags).not.toContain(
      'adjacent',
    )
  })
})

describe('courses and cycles', () => {
  it('a course is filed under courses, a craft course stays creative', () => {
    expect(classify(undefined, 'other', { title: 'Corso di inglese livello B1' }).category).toBe('courses')
    expect(classify(undefined, 'other', { title: 'Gruppo di conversazione sul cinema' }).category).not.toBe('courses')
    expect(classify(undefined, 'other', { title: 'Gruppo di lettura in inglese' }).category).toBe('courses')
    expect(classify(undefined, 'other', { title: 'Corso di ceramica' }).category).toBe('creative')
    expect(classify(undefined, 'other', { title: 'Corso di burraco' }).category).toBe('boardgames')
  })
  it('a bare "corso" (a street) or a long description does not make a course', () => {
    expect(classify(undefined, 'other', { title: 'Concerto in Corso Bettini' }).category).not.toBe('courses')
    const c = classify(undefined, 'other', {
      title: 'Serata di gala',
      description: 'Dopo il corso di formazione si cena.',
    })
    expect(c.category).not.toBe('courses')
  })
  it('cycleOf reads the number of meetings', () => {
    expect(cycleOf({ title: 'Fotografia', summary: '8 incontri ogni martedì dal 3 novembre' }, 'courses')).toEqual({
      meetings: 8,
    })
    expect(cycleOf({ title: 'Ciclo di 6 lezioni sul cinema' }, 'talks')).toEqual({ meetings: 6 })
    expect(cycleOf({ title: 'Ciclo di incontri sulla storia' }, 'talks')).toEqual({ meetings: null })
    expect(cycleOf({ title: 'Festival', description: '30 incontri con gli autori' }, 'festivals')).toBeNull()
    expect(cycleOf({ title: 'Il Faro', summary: '3 serate di spettacolo' }, 'theatre')).toBeNull()
    expect(cycleOf({ title: 'Corso', description: 'si articola in 5 lezioni' }, 'courses')).toEqual({ meetings: 5 })
  })
})

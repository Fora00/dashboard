import { useState } from 'react'
import { Link, Route, Routes, useParams } from 'react-router-dom'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Chip } from '../../../components/Chip'
import { INPUT } from '../../../components/field'
import { FOCUS_RING_INSET } from '../../../components/focus'
import { BackLink } from '../../../components/PageHeader'
import { SegmentedTabs } from '../../../components/SegmentedTabs'
import type { LearningCard } from '../../../lib/db'
import { backTo, useBack, useListParams, useSearchText } from '../../../lib/listState'
import { useLazyChunk } from '../../../lib/useLazyChunk'
import { useToday } from '../../../lib/useToday'
import { CourseLoading } from '../ui/CourseLoading'
import { FlipActions, FlipCard } from '../ui/FlipCard'
import { HtmlText } from '../engine/HtmlText'
import { NotDownloaded } from '../ui/NotDownloaded'
import { NotFound } from '../ui/NotFound'
import { ProgressBar } from '../ui/ProgressBar'
import { percent } from '../engine/progress'
import { loadedTheme, loadTheme, themeMetaById, visibleThemes } from './index'
import { wordLangs } from './merge'
import { useAllowedLangs } from './useAllowedLangs'
import { useThemes } from './useThemes'
import { LEGEND, LEGEND_FULL } from './legend'
import { POS_FILTERS, posMatches, searchThemes, type Hit, type PosFilter } from './search'
import { knownIn, themeCount, vocabDeck, vocabItemId } from './progress'
import { resetThemeLangs, setWordKnown, setWordLater, useVocabCards } from './store'
import { nextInDeck } from '../engine/progress'
import { DeckDone } from '../ui/DeckDone'
import {
  GENDER_LABEL,
  LANG_FLAG,
  LANG_LABEL,
  LANGS,
  type Lang,
  type VocabTheme,
  type VocabWord,
  type WordEntry,
} from './types'

// Route /learning/vocabolario: theme list -> one theme (dictionary + flashcards). Lazily loaded by Learning.tsx.
// Content comes only through ./index.ts (one chunk per language's words file, merged by id); marks are
// learningCards rows (./progress.ts). A word missing in a chosen language shows "—" and skips that language's card.

const LANGS_KEY = 'learning.vocab.langs'

/**
 * Chosen languages: a per-device convenience (browser storage). One to start with (each "Lo so" enters Ripasso once
 * per chosen language, so four would mean four reviews a word); the others are one tap away. A guest only
 * gets the languages of her granted courses (engine/access.ts visibleLangs), whatever the storage says.
 */
function useLangs(): [Lang[], (l: Lang) => void, Lang[]] {
  const allowed = useAllowedLangs()
  const [chosen, setChosen] = useState<Lang[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(LANGS_KEY) ?? 'null') as unknown
      if (Array.isArray(raw)) {
        const ok = LANGS.filter((l) => raw.includes(l))
        if (ok.length) return ok
      }
    } catch {
      /* storage unavailable: defaults */
    }
    return []
  })
  const inAllowed = chosen.filter((l) => allowed.includes(l))
  const langs = inAllowed.length ? inAllowed : allowed.slice(0, 1)
  const toggle = (l: Lang) => {
    if (!allowed.includes(l)) return
    const next = langs.includes(l) ? langs.filter((x) => x !== l) : allowed.filter((x) => x === l || langs.includes(x))
    if (next.length === 0) return // at least one language
    // Keep the choices for languages this viewer cannot see (another account on the same device).
    const stored = [...next, ...chosen.filter((x) => !allowed.includes(x))]
    setChosen(LANGS.filter((x) => stored.includes(x)))
    try {
      localStorage.setItem(LANGS_KEY, JSON.stringify(LANGS.filter((x) => stored.includes(x))))
    } catch {
      /* ignore */
    }
  }
  return [langs, toggle, allowed]
}

function LangPicker({ langs, toggle, allowed }: { langs: Lang[]; toggle: (l: Lang) => void; allowed: Lang[] }) {
  if (allowed.length < 2) return null
  return (
    <div role="group" aria-label="Lingue" className="flex flex-wrap gap-2">
      {allowed.map((l) => (
        <Chip key={l} active={langs.includes(l)} onClick={() => toggle(l)}>
          {LANG_FLAG[l]} {LANG_LABEL[l]}
        </Chip>
      ))}
    </div>
  )
}

const posOf = (raw: string | null): PosFilter => POS_FILTERS.find((f) => f.id === raw)?.id ?? 'all'

function ThemeList() {
  const [langs, toggle, allowed] = useLangs()
  const cards = useVocabCards() ?? []
  const known = knownIn(cards)
  // The words of every theme: the progress bars need the lists and the search scans them all.
  const { themes, failed } = useThemes()
  // Search and word type live in the URL: Back from a theme, or from a reload, finds them again.
  const [params, setParams] = useListParams()
  const [query, setQuery] = useSearchText(params.get('q') ?? '')
  const pos = posOf(params.get('tipo'))
  const setPos = (p: PosFilter) => setParams({ tipo: p === 'all' ? null : p })
  const back = useBack({ to: '/learning', label: 'Learning' })
  const searching = query.trim() !== ''
  const hits = searchThemes(themes ?? [], query, langs, pos)
  if (failed) return <NotDownloaded />
  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink to={back.to} onClick={back.onClick}>
          {back.label}
        </BackLink>
        <h1 className="text-2xl font-semibold tracking-tight">
          <span className="mr-2">🗂️</span>Vocabolario
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Parole italiane in spagnolo, francese, tedesco e russo, con le trascrizioni dei corsi. Scegli le lingue da
          ripassare.
        </p>
      </div>
      <LangPicker langs={langs} toggle={toggle} allowed={allowed} />
      <Link
        to="pronuncia"
        className="inline-flex min-h-10 w-fit items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        🗣️ Pronuncia: le regole in breve
      </Link>
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setParams({ q: e.target.value })
        }}
        placeholder="Cerca in italiano o nelle lingue scelte"
        aria-label="Cerca una parola"
        className={INPUT}
      />
      <PosPicker pos={pos} setPos={setPos} />
      {searching ? (
        <SearchResults hits={hits} langs={langs} cards={cards} loading={!themes} />
      ) : (
        <Card className="overflow-hidden p-0!">
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {visibleThemes(themes).map((m) => {
              const t = loadedTheme(m.id)
              const c = t ? themeCount(t.words, known, langs) : { done: 0, total: 0 }
              const p = percent(c.done, c.total)
              const info = [m.level, t && `${t.words.length} parole`].filter(Boolean).join(' · ')
              return (
                <li key={m.id}>
                  <Link
                    to={m.id}
                    className={`flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 ${FOCUS_RING_INSET}`}
                  >
                    <span className="w-7 text-center text-xl" aria-hidden>
                      {m.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{m.title}</span>
                      <span className="block truncate text-sm text-slate-500 dark:text-slate-400">{info || '…'}</span>
                    </span>
                    <span className="flex w-12 shrink-0 flex-col items-end gap-1">
                      <span className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">{p}%</span>
                      <ProgressBar percent={p} label={`${m.title}: parole conosciute`} />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Card>
      )}
    </div>
  )
}

function PosPicker({ pos, setPos }: { pos: PosFilter; setPos: (p: PosFilter) => void }) {
  return (
    <div role="group" aria-label="Tipo di parola" className="flex gap-2 overflow-x-auto">
      {POS_FILTERS.map((f) => (
        <Chip key={f.id} active={pos === f.id} onClick={() => setPos(f.id)}>
          {f.label}
        </Chip>
      ))}
    </div>
  )
}

function SearchResults({
  hits,
  langs,
  cards,
  loading,
}: {
  hits: Hit[]
  langs: Lang[]
  cards: LearningCard[]
  loading: boolean
}) {
  if (loading) return <p className="text-sm text-slate-500 dark:text-slate-400">Caricamento…</p>
  if (hits.length === 0) return <p className="text-sm text-slate-500 dark:text-slate-400">Nessuna parola trovata.</p>
  const known = knownIn(cards)
  return (
    <ul className="flex flex-col gap-2" aria-label="Risultati">
      {hits.map((h) => (
        <WordRow key={h.word.id} word={h.word} langs={langs} known={known} theme={h.theme} />
      ))}
    </ul>
  )
}

function PronunciationPage() {
  const [langs, toggle, allowed] = useLangs()
  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink to="/learning/vocabolario">Vocabolario</BackLink>
        <h1 className="text-2xl font-semibold tracking-tight">
          <span className="mr-2">🗣️</span>Pronuncia
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Come leggere le trascrizioni [ ]: le stesse regole dei corsi, lingua per lingua.
        </p>
      </div>
      <LangPicker langs={langs} toggle={toggle} allowed={allowed} />
      {langs.map((l) => (
        <section key={l} aria-labelledby={`pron-${l}`}>
          <Card className="flex flex-col gap-2 text-sm">
            <h2 id={`pron-${l}`} className="text-base font-semibold">
              {LANG_FLAG[l]} {LANG_LABEL[l]}
            </h2>
            <HtmlText html={LEGEND[l]} block />
            <h3 className="mt-1 text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">
              Tutte le regole
            </h3>
            <HtmlText html={LEGEND_FULL[l]} block />
          </Card>
        </section>
      ))}
    </div>
  )
}

function Legend({ langs }: { langs: Lang[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <Button variant="ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? 'Nascondi la legenda' : 'Come leggere le trascrizioni'}
      </Button>
      {open && (
        <div className="mt-2 flex flex-col gap-2 rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
          {langs.map((l) => (
            <div key={l}>
              <strong>
                {LANG_FLAG[l]} {LANG_LABEL[l]}
              </strong>
              <HtmlText html={LEGEND[l]} block />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function grammar(t: WordEntry): string {
  const bits: string[] = []
  if (t.plOnly) bits.push('pl')
  else if (t.g) bits.push(GENDER_LABEL[t.g])
  return bits.join(' ')
}

/**
 * One language of a word; `t` undefined = the word is not in that language's list yet ("—"). The language's own
 * Italian gloss shows when it differs from the headword; its Italian example only when the word has no shared one.
 */
function TrLine({ lang, t, word, showEx }: { lang: Lang; t: WordEntry | undefined; word: VocabWord; showEx: boolean }) {
  if (!t)
    return (
      <div className="flex gap-2">
        <span aria-label={LANG_LABEL[lang]} className="shrink-0">
          {LANG_FLAG[lang]}
        </span>
        <span className="text-slate-400 dark:text-slate-500" aria-label="non ancora presente">
          —
        </span>
      </div>
    )
  const g = grammar(t)
  return (
    <div className="flex gap-2">
      <span aria-label={LANG_LABEL[lang]} className="shrink-0">
        {LANG_FLAG[lang]}
      </span>
      <div className="min-w-0">
        <p>
          <span className="font-medium" lang={lang}>
            {t.w}
          </span>{' '}
          <span className="text-slate-500 dark:text-slate-400">[{t.pron}]</span>
          {g && <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">{g}</span>}
          {t.it !== word.it && <span className="ml-1.5 text-sm text-slate-500 dark:text-slate-400">= {t.it}</span>}
        </p>
        {t.pl && (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            pl. <span lang={lang}>{t.pl}</span>
            {t.plPron && <span className="text-slate-500 dark:text-slate-400"> [{t.plPron}]</span>}
          </p>
        )}
        {t.note && <p className="text-sm text-slate-600 dark:text-slate-400">{t.note}</p>}
        {showEx && t.ex && (
          <p className="text-sm text-slate-600 italic dark:text-slate-400" lang={lang}>
            {t.ex}
            {!word.exIt && t.exIt && (
              <span className="not-italic" lang="it">
                {' '}
                «{t.exIt}»
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  )
}

/** One dictionary row: Italian headword and the chosen translations; `theme` adds a theme tag (search results). */
function WordRow({
  word: w,
  langs,
  known,
  theme,
}: {
  word: VocabWord
  langs: Lang[]
  known: Set<string>
  theme?: VocabTheme
}) {
  const present = wordLangs(w, langs)
  const allKnown = present.length > 0 && present.every((l) => known.has(vocabItemId(w.id, l)))
  return (
    <li>
      <Card className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">{w.it}</h3>
          <span className="flex shrink-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {allKnown && <span>✓ la sai</span>}
            {theme && (
              <Link
                to={`/learning/vocabolario/${theme.id}`}
                state={backTo('Risultati')}
                className="inline-flex min-h-10 items-center rounded-full bg-slate-100 px-2.5 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                {theme.emoji} {theme.title}
              </Link>
            )}
          </span>
        </div>
        {w.note && <p className="text-sm text-slate-600 dark:text-slate-400">{w.note}</p>}
        {w.exIt && <p className="text-sm text-slate-600 italic dark:text-slate-400">«{w.exIt}»</p>}
        {langs.map((l) => (
          <TrLine key={l} lang={l} t={w[l]} word={w} showEx />
        ))}
      </Card>
    </li>
  )
}

function Dictionary({
  theme,
  langs,
  known,
  pos,
}: {
  theme: VocabTheme
  langs: Lang[]
  known: Set<string>
  pos: PosFilter
}) {
  const words = theme.words.filter((w) => posMatches(w, pos))
  if (words.length === 0)
    return <p className="text-sm text-slate-500 dark:text-slate-400">Nessuna parola di questo tipo nel tema.</p>
  return (
    <ul className="flex flex-col gap-2">
      {words.map((w) => (
        <WordRow key={w.id} word={w} langs={langs} known={known} />
      ))}
    </ul>
  )
}

function Flashcards({ theme, langs, known }: { theme: VocabTheme; langs: Lang[]; known: Set<string> }) {
  const today = useToday()
  const [position, setPosition] = useState(0)
  const [flipped, setFlipped] = useState(false)
  // Going through a finished deck again: every word once, in order, nothing deleted.
  const [replay, setReplay] = useState(false)
  const deck = vocabDeck(theme.words, replay ? new Set() : known, langs)
  const start = (again: boolean) => {
    setReplay(again)
    setPosition(0)
    setFlipped(false)
  }

  if (deck.length === 0)
    return (
      <DeckDone
        text="Conosci tutte le parole nelle lingue scelte"
        onReplay={() => start(true)}
        onReset={() => {
          void resetThemeLangs(theme.words, known, langs)
          start(false)
        }}
      />
    )

  const pos = Math.min(position, deck.length - 1)
  const word: VocabWord | undefined = theme.words[deck[pos]!]
  if (!word) return null
  const present = wordLangs(word, langs)
  const next = () => {
    if (replay && pos === deck.length - 1) return start(false)
    setPosition(nextInDeck(pos, deck.length))
    setFlipped(false)
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
        Parola {pos + 1} di {deck.length} {replay ? '· ripassi il mazzo, non si cancella nulla' : 'da imparare'}
      </p>
      <FlipCard
        onFlip={() => setFlipped((f) => !f)}
        label={flipped ? 'Mostra la parola italiana' : 'Mostra la traduzione'}
        tag={flipped ? 'Traduzione' : 'Italiano'}
      >
        <p className="text-xl leading-snug font-medium">{word.it}</p>
        {flipped && (
          <div className="flex flex-col gap-2 text-base">
            {present.map((l) => (
              <TrLine key={l} lang={l} t={word[l]} word={word} showEx={false} />
            ))}
          </div>
        )}
      </FlipCard>
      <FlipActions
        flipped={flipped}
        hint="Dilla a voce nelle lingue scelte, poi tocca la carta."
        onKnown={() => {
          const toLearn = present.filter((l) => !known.has(vocabItemId(word.id, l)))
          if (toLearn.length > 0) void setWordKnown(word.id, toLearn, true)
          // Outside a replay the known word leaves the deck, and the next one takes its place.
          if (replay) next()
          else setFlipped(false)
        }}
        onLater={() => {
          void setWordLater(word.id, present, known, today)
          next()
        }}
      />
    </div>
  )
}

type TabId = 'dict' | 'cards'

function ThemeView({ theme }: { theme: VocabTheme }) {
  const [langs, toggle, allowed] = useLangs()
  const [params, setParams] = useListParams()
  const tab: TabId = params.get('tab') === 'cards' ? 'cards' : 'dict'
  const pos = posOf(params.get('tipo'))
  const back = useBack({ to: '/learning/vocabolario', label: 'Vocabolario' })
  const cards = useVocabCards()
  const known = knownIn(cards ?? [])
  const c = themeCount(theme.words, known, langs)
  const p = percent(c.done, c.total)
  const tabs: { id: TabId; label: string }[] = [
    { id: 'dict', label: `Dizionario (${theme.words.length})` },
    { id: 'cards', label: 'Flashcard' },
  ]
  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink to={back.to} onClick={back.onClick}>
          {back.label}
        </BackLink>
        <h1 className="text-2xl font-semibold tracking-tight">
          <span className="mr-2">{theme.emoji}</span>
          {theme.title}
        </h1>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex-1">
            <ProgressBar percent={p} label={`${theme.title}: parole conosciute`} />
          </div>
          <span className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {p}% · {c.done}/{c.total}
          </span>
        </div>
      </div>
      <LangPicker langs={langs} toggle={toggle} allowed={allowed} />
      <Legend langs={langs} />
      <SegmentedTabs
        label="Sezioni del tema"
        options={tabs}
        value={tab}
        onChange={(id) => setParams({ tab: id === 'dict' ? null : id })}
      />
      <div role="tabpanel">
        {tab === 'dict' && (
          <div className="flex flex-col gap-3">
            <PosPicker pos={pos} setPos={(p) => setParams({ tipo: p === 'all' ? null : p })} />
            <Dictionary theme={theme} langs={langs} known={known} pos={pos} />
          </div>
        )}
        {/* Mounted once the saved marks have loaded, so the deck starts from them. */}
        {tab === 'cards' && cards && <Flashcards theme={theme} langs={langs} known={known} />}
      </div>
    </div>
  )
}

/** Lazy theme content, same shape as useCourse: sync when the chunk is cached, otherwise loads it once. */
function ThemePage() {
  const { themeId = '' } = useParams()
  const { value, status } = useLazyChunk(themeId, loadedTheme(themeId), themeMetaById(themeId) !== undefined, loadTheme)
  if (value) return <ThemeView key={value.id} theme={value} />
  if (status === 'failed') return <NotDownloaded />
  if (status === 'missing') return <NotFound what="Tema" />
  return <CourseLoading />
}

export default function VocabPage() {
  return (
    <Routes>
      <Route index element={<ThemeList />} />
      {/* Static segment: ranks above :themeId (vocab.test.ts keeps "pronuncia" out of the theme ids). */}
      <Route path="pronuncia" element={<PronunciationPage />} />
      <Route path=":themeId" element={<ThemePage />} />
    </Routes>
  )
}

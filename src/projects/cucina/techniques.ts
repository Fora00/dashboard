// Cucina "Tecniche" (CU6): lesson sheets on knife cuts and, later, other basic techniques.
// Local-only typed data, no Dexie, no fetch: everything is in the bundle, so it works offline.
// One file per group in lessons/, concatenated into LESSONS below.
//
// Sources the lesson texts were checked against (consulted 2026-12-15):
// - Classic French cut sizes (brunoise 2 mm, small dice 3 mm, medium 6 mm, large 12 mm; julienne
//   and allumette 2 x 2 x 40-60 mm, batonnet 6 x 6 x 50-60 mm): Escoffier / Le Repertoire de la
//   cuisine, CIA "The Professional Chef", Larousse Gastronomique.
// - Italian cooking schools and Accademia Italiana della Cucina for the Italian words
//   (dadolata, battuto, soffritto, rondelle, spicchi).
// - Knife safety and honing vs sharpening: Serious Eats "Knife Skills 101", America's Test Kitchen.
// Added with CU9-CU12 (consulted 2026-12-15, from memory of these references, not re-fetched):
// - Cut names of beef and pork: Italian butchery terms (tagli anatomici del bovino e del suino,
//   Ministero delle politiche agricole / Assica), regional names vary (e.g. lonza = lombo,
//   reale = spalla alta in some regions): the lessons give the most common name.
// - Safe internal temperatures (poultry 74 C, ground meat 71 C, whole beef/pork 63 C plus rest,
//   fish 63 C) and the 5-60 C danger zone: USDA FSIS "Safe Minimum Internal Temperature Chart";
//   EFSA / Ministero della Salute give the same logic (EU hygiene rules use 4 C / 63 C holding).
// - Maillard, starch gelatinisation (60-80 C), salt and resting meat, emulsions, smoke points:
//   Harold McGee "On Food and Cooking"; Serious Eats Food Lab (J. Kenji Lopez-Alt); Cook's
//   Illustrated. Smoke points are approximate: they change with refining and freshness.
// - Baker's percentages (flour = 100 %): Artusi and Italian bakery manuals for hydration ranges;
//   Associazione Verace Pizza Napoletana (AVPN) disciplinare for Neapolitan pizza; King Arthur.
// - Mother-dough and brewer's-yeast ratios, pasta frolla ratios: Giallo Zafferano / Accademia
//   Italiana della Cucina; treat the figures as starting points, flours differ.

export type LessonGroup = 'coltello' | 'carne-pesce' | 'cotture' | 'basi' | 'impasti' | 'scienza'

export const GROUPS: LessonGroup[] = ['coltello', 'carne-pesce', 'cotture', 'basi', 'impasti', 'scienza']

export const GROUP_LABELS: Record<LessonGroup, string> = {
  coltello: 'Coltello e tagli',
  'carne-pesce': 'Carne e pesce',
  cotture: 'Cotture',
  basi: 'Basi e brodi',
  impasti: 'Impasti',
  scienza: 'Il perché (scienza)',
}

export interface Lesson {
  /** Kebab-case, unique. */
  id: string
  title: string
  emoji: string
  group: LessonGroup
  /** One line, shown in the list. */
  summary: string
  what: string
  why: string
  steps: string[]
  mistakes: string[]
  /** Optional table (cut lists, percentages, smoke points), rendered under "Tabella". */
  table?: { head: string[]; rows: string[][] }
  /** e.g. "cubetti 2-3 mm". */
  sizes?: string
  /** Id of an inline SVG drawing in figures.tsx (FIGURES). */
  figure?: string
  /** Words this lesson defines (word index). */
  terms?: string[]
  /** Food ids (kebab slugs) of the glossary, resolved later. */
  relatedFoods?: string[]
  relatedLessons?: string[]
}

import { BASI } from './lessons/basi'
import { CARNE_PESCE } from './lessons/carne-pesce'
import { COLTELLO } from './lessons/coltello'
import { COTTURE } from './lessons/cotture'
import { IMPASTI } from './lessons/impasti'
import { SCIENZA } from './lessons/scienza'

export const LESSONS: Lesson[] = [...COLTELLO, ...CARNE_PESCE, ...COTTURE, ...BASI, ...IMPASTI, ...SCIENZA]

/** Lowercase, no accents, single spaces. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Lessons matching `q` (accent/case-insensitive) in title, terms or summary; optional group. */
export function searchLessons(q: string, group?: LessonGroup, lessons: readonly Lesson[] = LESSONS): Lesson[] {
  const n = normalize(q)
  return lessons.filter((l) => {
    if (group && l.group !== group) return false
    if (!n) return true
    return [l.title, l.summary, ...(l.terms ?? [])].some((t) => normalize(t).includes(n))
  })
}

export function lessonById(id: string, lessons: readonly Lesson[] = LESSONS): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}

export interface TermEntry {
  term: string
  lessonId: string
}

/** Every defined word with its lesson, A-Z (accent-insensitive), one entry per term. */
export function termIndex(lessons: readonly Lesson[] = LESSONS): TermEntry[] {
  const seen = new Set<string>()
  const out: TermEntry[] = []
  for (const l of lessons) {
    for (const term of l.terms ?? []) {
      const k = normalize(term)
      if (seen.has(k)) continue
      seen.add(k)
      out.push({ term, lessonId: l.id })
    }
  }
  return out.sort((a, b) => normalize(a.term).localeCompare(normalize(b.term), 'it'))
}

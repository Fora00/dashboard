import type { CucinaRecipe } from '../../lib/db'
import { lines } from './recipes'

// Portions of a recipe (RV15): the quantities of an ingredient line for more or fewer people. View and shared text
// only, the stored recipe never changes.

const FRACTIONS: Record<string, string> = { '½': '1/2', '¼': '1/4', '¾': '3/4' }
/** 1.500 | 1 1/2 | 1/2 | 1,5 | 200 */
const NUM = '\\d{1,3}\\.\\d{3}(?!\\d)|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?'
const UNIT = 'kg|gr|g|grammi|etti|etto|hg|ml|cl|dl|l|litri|litro'
const HALF = /^mezz[oa]\b/i
const ONE = /^un[oa]?\b(?!\s+(?:po|pizzic|filo|manciat|goccio|spruzz))/i

function toNumber(raw: string): number {
  const s = raw.trim()
  if (/^\d{1,3}\.\d{3}$/.test(s)) return Number(s.replace('.', ''))
  const f = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/)
  if (f) return Number(f[1] ?? 0) + Number(f[2]) / Number(f[3])
  return Number(s.replace(',', '.'))
}

/** Whole from 20 up, else at most two decimals; Italian comma, no thousands dot. */
const show = (n: number) => String(n >= 20 ? Math.round(n) : Math.round(n * 100) / 100).replace('.', ',')

export interface ScaledLine {
  text: string
  /** False = no quantity was found to change ("sale q.b."). */
  scaled: boolean
}

export function scaleLine(line: string, factor: number): ScaledLine {
  if (factor === 1) return { text: line, scaled: true }
  const plain = line.replace(
    /(\d)?([½¼¾])/g,
    (_, d: string | undefined, c: string) => (d ? `${d} ` : '') + FRACTIONS[c]!,
  )
  // "1 cucchiaio e mezzo": two halves of one number, better left to the reader than half scaled.
  if (/\be mezz[oa]\b/i.test(plain)) return { text: line, scaled: false }
  let scaled = false
  const times = (n: string) => {
    scaled = true
    return show(toNumber(n) * factor)
  }
  // The count at the start ("2 uova", "2-3 uova", "mezza cipolla", "un uovo").
  const digits = plain.replace(HALF, '1/2').replace(ONE, '1')
  let text = digits.replace(
    new RegExp(`^(${NUM})(?:(\\s*-\\s*)(${NUM}))?(?!\\s*%|[\\d/])`),
    (_, a: string, dash?: string, b?: string) => (dash && b ? `${times(a)}${dash}${times(b)}` : times(a)),
  )
  const counted = scaled
  const head = counted ? (text.match(/^[\d,]+(?:\s*-\s*[\d,]+)?/)?.[0].length ?? 0) : 0
  // Weights further on ("farina 200 g", "4 biscotti, 32 g"). After a count, "da 80 g" is the size of one pack.
  const rest = text
    .slice(head)
    .replace(
      new RegExp(`(^|[^\\d.,/])(${NUM})(?=\\s*(?:${UNIT})\\b)`, 'gi'),
      (all, before: string, n: string, at: number, s: string) =>
        counted && /\bda\s*$/i.test(s.slice(0, at) + before) ? all : before + times(n),
    )
  text = text.slice(0, head) + rest
  // "uova 4", never "farina 00" or "tipo 1".
  if (!scaled)
    text = text.replace(new RegExp(`(^|\\s)(${NUM})$`), (all, before: string, n: string, at: number, s: string) =>
      /^0/.test(n) || /\btipo$/i.test(s.slice(0, at)) ? all : before + times(n),
    )
  return scaled ? { text, scaled } : { text: line, scaled }
}

const portions = (n: number) => `${n} ${n === 1 ? 'porzione' : 'porzioni'}`

/** The recipe as plain text to send: name, portions, ingredients, steps. Notes, votes, source and Menu stay private. */
export function recipeText(r: CucinaRecipe, servings: number): string {
  const factor = servings / r.servings
  const parts = [`${r.name} (${portions(servings)})`]
  const ingredients = lines(r.ingredients).map((l) => `- ${scaleLine(l, factor).text}`)
  const steps = lines(r.steps).map((l, i) => `${i + 1}. ${l}`)
  if (ingredients.length > 0) parts.push(`Ingredienti\n${ingredients.join('\n')}`)
  if (steps.length > 0) {
    const note = factor !== 1 && stepsHaveWeights(r.steps) ? ` (dosi per ${portions(r.servings)})` : ''
    parts.push(`Preparazione${note}\n${steps.join('\n')}`)
  }
  return parts.join('\n\n')
}

/** The steps name weights too, and those are never rescaled. */
export const stepsHaveWeights = (steps: string) => new RegExp(`\\d\\s*(?:${UNIT})\\b`, 'i').test(steps)

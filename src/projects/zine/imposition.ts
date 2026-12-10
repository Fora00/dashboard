// Saddle-stitch imposition and print options for the zine (pure, tested).

export type PrintMode = 'booklet' | 'single'
export type PrintSides = 'all' | 'fronts' | 'backs' | 'backs-rev'

export interface PrintOptions {
  mode: PrintMode
  sides: PrintSides
  creep: number
  marks: boolean
  paper: boolean
  // PDF rasterization resolution (200 / 250 / 300); absent in docs saved before the option existed.
  dpi?: number
}

export interface SheetSide {
  // Sheet index: 0 = outermost sheet.
  i: number
  side: 'front' | 'back'
  // Page indexes (0-based), left then right.
  pages: [number, number]
}

// n pages (multiple of 4) -> n/4 A4 sheets, each with a front and a back holding two A5 pages.
// 8 pages: 8|1, 2|7, 6|3, 4|5 (1-based).
export function imposition(n: number): SheetSide[] {
  const sheets: SheetSide[] = []
  for (let i = 0; i < n / 4; i++) {
    sheets.push({ i, side: 'front', pages: [n - 1 - 2 * i, 2 * i] })
    sheets.push({ i, side: 'back', pages: [2 * i + 1, n - 2 - 2 * i] })
  }
  return sheets
}

// The sheet sides to output for the chosen "Lati" option (booklet mode).
export function selectSides(n: number, sides: PrintSides): SheetSide[] {
  let out = imposition(n)
  if (sides === 'fronts') out = out.filter((s) => s.side === 'front')
  if (sides === 'backs' || sides === 'backs-rev') out = out.filter((s) => s.side === 'back')
  if (sides === 'backs-rev') out.reverse()
  return out
}

/** One page cell on the mini zine sheet (A4 landscape, 4 columns x 2 rows). */
export interface MiniCell {
  /** Page index, 0-based. */
  page: number
  /** Column 0..3 left to right, row 0 = top, 1 = bottom. */
  col: number
  row: number
  /** Turned 180° (top row: it ends up upright on the back of the folded strip). */
  rotated: boolean
}

// Mini zine (T12): one A4 landscape sheet. Bottom row left to right 6, 7, 8 (back), 1 (cover) upright; top row
// left to right 5, 4, 3, 2 turned 180° (1-based). Fold the top row behind, slit the middle two columns along
// the horizontal fold, push into a cross: spreads 2|3, 4|5, 6|7, back 8 behind cover 1.
export function miniImposition(): MiniCell[] {
  const top = [4, 3, 2, 1].map((page, col) => ({ page, col, row: 0, rotated: true }))
  const bottom = [5, 6, 7, 0].map((page, col) => ({ page, col, row: 1, rotated: false }))
  return [...top, ...bottom]
}

export const slug = (s: string) =>
  (s || 'zine')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '') || 'zine'

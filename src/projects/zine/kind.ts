// The two kinds of zine (T12): the bindable A5 booklet (saddle stitch, A4 sheets front/back) and the mini
// zine (one A4 sheet, 8 small pages, one cut, folds). Docs saved before the kind existed are booklets.

export type ZineKind = 'booklet' | 'mini'

export interface PageSize {
  /** Page width and height in mm. */
  w: number
  h: number
}

export const PAGE_SIZES: Record<ZineKind, PageSize> = {
  booklet: { w: 148, h: 210 },
  // A4 / 8: the same √2 ratio as A5, half its sides.
  mini: { w: 74.25, h: 105 },
}

/** A mini zine always has exactly this many pages. */
export const MINI_PAGES = 8

/** The doc's kind; anything but 'mini' (absent in old docs and .json files) is a booklet. */
export const kindOf = (z: { kind?: unknown } | null | undefined): ZineKind => (z?.kind === 'mini' ? 'mini' : 'booklet')

export const pageSizeOf = (z: { kind?: unknown } | null | undefined): PageSize => PAGE_SIZES[kindOf(z)]

export const KIND_LABEL: Record<ZineKind, string> = {
  booklet: 'Libretto da rilegare (A5, fogli A4 fronte/retro)',
  mini: 'Mini zine (1 foglio A4, 8 pagine)',
}

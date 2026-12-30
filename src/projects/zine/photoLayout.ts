import type { ImageEl } from './doc'
import { type PageSize, type ZineKind, MINI_PAGES, pageSizeOf } from './kind'
import { r1, uid } from './util'

// Photos-only zines (T19), the pure part: how many pages a set of photos makes, and a photo's box on its page.

/** Most photos in a photo booklet: 8 sheets still fold and staple, and a phone still holds the zine in memory. */
export const MAX_BOOKLET_PHOTOS = 32

/** How many photos a new photo zine takes, one per page. */
export const maxPhotos = (kind: ZineKind) => (kind === 'mini' ? MINI_PAGES : MAX_BOOKLET_PHOTOS)

/** Pages for `n` photos: always 8 in a mini, the next multiple of 4 in a booklet (the last ones stay blank). */
export const photoPageCount = (kind: ZineKind, n: number) =>
  kind === 'mini' ? MINI_PAGES : Math.max(4, Math.ceil(Math.min(n, MAX_BOOKLET_PHOTOS) / 4) * 4)

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** A picture of ratio `ar` (height / width) centred in `box`: whole ('contain'), or filling it and running over
 *  two of its edges ('cover'; the page cuts what sticks out). */
export function fitBox(ar: number, box: Box, how: 'contain' | 'cover'): Box {
  const byHeight = how === 'contain' ? ar > box.h / box.w : ar < box.h / box.w
  const w = byHeight ? r1(box.h / ar) : box.w
  const h = byHeight ? box.h : r1(box.w * ar)
  return { x: r1(box.x + (box.w - w) / 2), y: r1(box.y + (box.h - h) / 2), w, h }
}

export const fullPage = (p: PageSize): Box => ({ x: 0, y: 0, w: p.w, h: p.h })

/** Longest side kept of a photo in a photos-only zine, px: a full page at about 300 dpi on a mini, 200 on a booklet. */
export const MAX_PX: Record<ZineKind, number> = { mini: 1300, booklet: 1800 }

/** Where a photo of ratio `ar` goes in a photos-only zine: filling the page to the edges, or whole inside it. */
export const photoBox = (ar: number, z: { kind?: ZineKind; wholePhotos?: boolean }) =>
  fitBox(ar, fullPage(pageSizeOf(z)), z.wholePhotos ? 'contain' : 'cover')

/** A photo of a photos-only zine: placed by `photoBox`, in colour. */
export const photoEl = (orig: string, ar: number, z: { kind?: ZineKind; wholePhotos?: boolean }): ImageEl => ({
  id: uid(),
  type: 'image',
  ...photoBox(ar, z),
  rot: 0,
  z: 1,
  orig,
  src: orig,
  mode: 'orig',
  contrast: 30,
  invert: false,
  multiply: false,
  tint: 'ink',
})

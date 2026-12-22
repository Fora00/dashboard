import { type ImageEl, type ZineDoc, blankOf } from './doc'
import { closeBtn, progress as showProgress } from './exportZine'
import { afterLoad, change, cloneDoc, pushHistory } from './history'
import { importImage, UnreadableFile } from './imageFiles'
import { processImage } from './images'
import { type ZineKind, pageSizeOf } from './kind'
import { fitBox, fullPage, maxPhotos, photoPageCount } from './photoLayout'
import { dom, ed } from './state'
import { loadImg, uid } from './util'
import { resetView } from './view'

// Photos-only zine (T19): pick the photos, get the zine laid out, one photo a page to the edges, in the order
// picked, in colour. The result is a normal zine: every photo can still be moved, changed or written over.

/** Longest side kept, in px: a full page at about 300 dpi on a mini, 200 on a booklet. */
const MAX_PX: Record<ZineKind, number> = { mini: 1300, booklet: 1800 }

const progress = (msg: string, value: number, actions: HTMLElement[] = []) => showProgress(msg, value, actions, 'Foto')

const photoEl = (orig: string, ar: number, z: ZineDoc): ImageEl => ({
  id: uid(),
  type: 'image',
  ...fitBox(ar, fullPage(pageSizeOf(z)), 'cover'),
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

/** Replaces the zine with one made of `files` (one undo step). Files that cannot be read are skipped and named;
 *  no readable photo at all leaves the current zine as it is. */
export async function newPhotoZine(kind: ZineKind, files: readonly File[]) {
  const me = ed
  if (!files.length || me.pdfBusy) return
  const max = maxPhotos(kind)
  const wanted = Math.min(files.length, max)
  const base = blankOf(kind)
  const els: ImageEl[] = []
  const failed: string[] = []
  let left = 0
  for (const f of files) {
    if (els.length === max) {
      left++
      continue
    }
    progress(`Foto ${els.length + 1} di ${wanted}…`, els.length / wanted)
    try {
      const orig = await importImage(f, MAX_PX[kind])
      const img = await loadImg(orig)
      els.push(photoEl(orig, img.naturalHeight / img.naturalWidth, base))
    } catch (err) {
      failed.push((f.name || 'immagine') + (err instanceof UnreadableFile ? ' (non scaricata sul dispositivo?)' : ''))
    }
    if (me.disposed) return
  }
  if (els.length) {
    pushHistory()
    ed.zine = {
      ...base,
      photos: true,
      title: 'La mia zine di foto',
      pageNumbers: false,
      guides: false,
      pages: Array.from({ length: photoPageCount(kind, els.length) }, (_, i) => ({
        bg: 'paper' as const,
        els: els[i] ? [els[i]] : [],
      })),
    }
    ed.cur = 0
    ed.selPage = 0
    ed.sel = null
    resetView()
    afterLoad()
  }
  const notes = [
    left && `Ho usato le prime ${max} foto: ${left === 1 ? '1 è rimasta' : `${left} sono rimaste`} fuori.`,
    failed.length && `Non sono riuscito ad aprire: ${failed.join(', ')}.`,
  ].filter(Boolean)
  if (notes.length) progress(notes.join(' '), 1, [closeBtn('OK')])
  else dom.progDlg.close()
}

const allPhotos = (z: ZineDoc) => z.pages.flatMap((p) => p.els.filter((e): e is ImageEl => e.type === 'image'))

/** True when every photo has the black and white photocopy look. */
export const allCopied = (z: ZineDoc) => {
  const photos = allPhotos(z)
  return photos.length > 0 && photos.every((e) => e.mode === 'xerox')
}

/** Every photo of the zine to photocopy, or back to its colours (one undo step). */
export async function setAllCopied(on: boolean) {
  const me = ed
  if (me.pdfBusy) return
  // Worked out on a copy: the page changes once, when every photo is ready.
  const next = cloneDoc(ed.zine)
  const photos = allPhotos(next)
  try {
    for (const [i, el] of photos.entries()) {
      progress(`Foto ${i + 1} di ${photos.length}…`, i / photos.length)
      el.mode = on ? 'xerox' : 'orig'
      await processImage(el, 'image/jpeg')
      if (me.disposed) return
    }
    change(() => {
      ed.zine = next
    })
    dom.progDlg.close()
  } catch (e) {
    console.error('photo effect failed', e)
    progress('Non sono riuscito a cambiare le foto. La zine è rimasta com’era.', 0, [closeBtn()])
  }
}

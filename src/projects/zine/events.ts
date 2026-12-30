import { addEl, duplicate, removeSel, swapPage, addPages, removePages } from './pages'
import { addImageFiles } from './images'
import { confirm } from '../../lib/confirm'
import { blankOf, type ZineDoc, loadDoc, isUntouched } from './doc'
import { dom, ed, findEl, selNode, nextZ, on } from './state'
import { kindOf, MINI_PAGES, type ZineKind } from './kind'
import { newPhotoZine } from './photoZine'
import { openPrint, exportJson, onPrintClose } from './exportZine'
import { quickSize, quickColor } from './selection'
import { r1 } from './util'
import { render, goPage, resetView } from './view'
import { setMenu, setAddMenu, setSheet, toggleSheet } from './sheets'
import { stopWriting, editText } from './writing'
import { undo, redo, change, pushHistory, afterLoad, liveChange } from './history'

// Buttons, dialogs, files, drag and drop, paste and keyboard.

// Drops land anywhere in the editor (page, panels, thumbnails). While the zine is mounted the window also
// swallows drops, so a near miss never makes the browser open the image in place of the app.
export const hasFiles = (e: DragEvent) =>
  [...(e.dataTransfer?.types ?? [])].some((t) => t === 'Files' || t === 'text/uri-list')

// Focus somewhere in the dashboard outside the editor (palette, dialogs): leave keys and paste alone.
export const focusElsewhere = () => {
  const a = document.activeElement
  return !!a && a !== document.body && !dom.root.contains(a)
}

export function bindEvents() {
  dom.root.addEventListener(
    'click',
    (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
      const act = btn?.dataset.act
      if (!act || !dom.root.contains(btn)) return
      if (act !== 'menu') setMenu(false)
      if (act !== 'add-menu') setAddMenu(false)
      // A bar button while writing (Annulla, a tab): writing ends first, so what was typed is saved.
      if (ed.editing && act !== 'menu' && act !== 'el-edit') stopWriting()
      const f = () => (ed.sel ? findEl(ed.sel) : null)
      const acts: Record<string, () => void> = {
        text: () => addEl('text'),
        tape: () => addEl('tape'),
        box: () => addEl('box'),
        image: () => dom.fileImg.click(),
        undo,
        redo,
        print: openPrint,
        open: () => dom.fileJson.click(),
        export: exportJson,
        new: () => {
          if (dom.newDlg.open) return
          dom.newDlg.returnValue = ''
          dom.photosOnly.checked = false
          dom.newDlg.showModal()
        },
        menu: () => setMenu(dom.menu.hidden === true),
        'add-menu': () => setAddMenu(dom.addMenu.hidden === true),
        settings: () => {
          ed.sel = null
          ed.lastTab.none = 'zine'
          render()
          setSheet('panel', 'full')
        },
        props: () => toggleSheet('panel'),
        pages: () => toggleSheet('nav'),
        layers: () => toggleSheet('layers'),
        'layers-open': () => setSheet('layers'),
        prev: () => void goPage(-1),
        next: () => void goPage(1),
        'sheet-close': () => setSheet('none'),
        'el-edit': () => {
          const n = selNode()
          if (n) editText(n)
        },
        'el-dup': duplicate,
        'el-front': () => {
          const x = f()
          if (x)
            change(() => {
              x.el.z = nextZ(x.pi)
            })
        },
        'el-del': removeSel,
        'q-smaller': () => quickSize(1 / 1.15),
        'q-bigger': () => quickSize(1.15),
        'q-color': quickColor,
        'q-more': () => setSheet('panel'),
        'pg-left': () => swapPage(ed.selPage, -1),
        'pg-right': () => swapPage(ed.selPage, 1),
        add4: addPages,
        rm4: removePages,
      }
      acts[act]?.()
    },
    { signal: ed.ac.signal },
  )
  // Close the ⋯ menu on any press outside it.
  dom.root.addEventListener(
    'pointerdown',
    (e) => {
      if (dom.menu.hidden !== true && !(e.target as HTMLElement).closest('.z-menu, .z-more')) setMenu(false)
      if (dom.addMenu.hidden !== true && !(e.target as HTMLElement).closest('.z-addmenu, .z-addbtn')) setAddMenu(false)
    },
    { signal: ed.ac.signal, capture: true },
  )

  dom.printDlg.addEventListener('close', () => void onPrintClose(), { signal: ed.ac.signal })
  // Nuova: the dialog's buttons are the kinds (T12); Annulla, Esc or a backdrop close keep the current zine.
  dom.newDlg.addEventListener(
    'close',
    () => {
      const kind = dom.newDlg.returnValue
      // Photos only: the zine changes once the photos are picked (filePhotos below).
      if ((kind !== 'booklet' && kind !== 'mini') || dom.photosOnly.checked) return
      pushHistory()
      ed.zine = blankOf(kind)
      ed.cur = 0
      ed.selPage = 0
      ed.sel = null
      resetView()
      afterLoad()
    },
    { signal: ed.ac.signal },
  )
  // Photos only (T19): the picker opens inside the tap itself (iOS refuses it later). Closing it without photos
  // keeps the current zine.
  let photoKind: ZineKind = 'booklet'
  dom.newDlg.addEventListener(
    'click',
    (e) => {
      const kind = (e.target as HTMLElement).closest<HTMLButtonElement>('.z-kind-btn')?.value
      if (!kind || !dom.photosOnly.checked) return
      photoKind = kind === 'mini' ? 'mini' : 'booklet'
      dom.filePhotos.click()
    },
    { signal: ed.ac.signal },
  )
  dom.filePhotos.addEventListener(
    'change',
    () => {
      void newPhotoZine(photoKind, [...(dom.filePhotos.files ?? [])])
      dom.filePhotos.value = ''
    },
    { signal: ed.ac.signal },
  )
  dom.fileImg.addEventListener(
    'change',
    () => {
      void addImageFiles([...(dom.fileImg.files ?? [])])
      dom.fileImg.value = ''
    },
    { signal: ed.ac.signal },
  )
  dom.fileJson.addEventListener(
    'change',
    async () => {
      const f = dom.fileJson.files?.[0]
      dom.fileJson.value = ''
      if (!f) return
      try {
        const z = JSON.parse(await f.text()) as Partial<ZineDoc>
        if (!Array.isArray(z.pages) || !z.pages.length || z.pages.length % 4) throw new Error('file non valido')
        if (kindOf(z) === 'mini' && z.pages.length !== MINI_PAGES) throw new Error('mini zine non di 8 pagine')
        // Read in full before touching anything: a file that fails leaves the current zine as it is.
        const next = loadDoc(z)
        const me = ed
        if (
          !isUntouched(me.zine) &&
          !(await confirm({
            title: 'Sostituire la zine di adesso?',
            body: 'Il file prende il suo posto. Se ti serve tenerla, annulla e usa prima Salva .json.',
            confirmLabel: 'Sostituisci',
            danger: true,
          }))
        )
          return
        if (me.disposed) return
        pushHistory()
        ed.zine = next
        ed.cur = 0
        ed.sel = null
        afterLoad()
      } catch (err) {
        alert('Impossibile aprire: ' + (err instanceof Error ? err.message : String(err)))
      }
    },
    { signal: ed.ac.signal },
  )
  on(window, 'dragover', (e) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = dom.root.contains(e.target as Node) ? 'copy' : 'none'
  })
  on(window, 'drop', (e) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    if (dom.root.inert || !dom.root.contains(e.target as Node)) return
    const pageD = (e.target as HTMLElement).closest<HTMLElement>('.z-spread .page')
    const pi = pageD ? +(pageD.dataset.pi ?? 0) : ed.selPage
    const files = [...(e.dataTransfer?.files ?? [])]
    if (files.length) return void addImageFiles(files, pi)
    // An image dragged from another web page: only a URL comes along. Fetch it if the site allows (CORS).
    const url = e.dataTransfer
      ?.getData('text/uri-list')
      .split('\n')
      .find((l) => l && !l.startsWith('#'))
    if (!url) return
    void fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) =>
        addImageFiles([new File([b], url.split('/').pop()?.split('?')[0] || 'immagine', { type: b.type })], pi),
      )
      .catch(() => alert("Questo sito non lascia copiare l'immagine: salvala sul computer e trascina il file."))
  })
  on(window, 'paste', (e) => {
    if (
      dom.root.inert ||
      ed.editing ||
      focusElsewhere() ||
      /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')
    )
      return
    const files = [...(e.clipboardData?.items ?? [])].filter((i) => i.kind === 'file').map((i) => i.getAsFile())
    if (files.length) {
      e.preventDefault()
      void addImageFiles(files)
    }
  })

  on(window, 'keydown', (e) => {
    if (
      dom.root.inert ||
      ed.editing ||
      focusElsewhere() ||
      /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? '') ||
      dom.printDlg.open ||
      dom.progDlg.open
    )
      return
    const mod = e.metaKey || e.ctrlKey
    const key = e.key.toLowerCase()
    if (mod && key === 'z') {
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
      return
    }
    if (mod && key === 'y') {
      e.preventDefault()
      redo()
      return
    }
    if (mod && key === 'd') {
      e.preventDefault()
      duplicate()
      return
    }
    if (mod && key === 'p') {
      e.preventDefault()
      openPrint()
      return
    }
    if (mod) return
    if (e.key === 'PageDown') {
      goPage(1)
      return
    }
    if (e.key === 'PageUp') {
      goPage(-1)
      return
    }
    if (e.key === 'Escape') {
      ed.sel = null
      render()
      return
    }
    const f = ed.sel && findEl(ed.sel)
    if (!f) return
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      removeSel()
      return
    }
    const step = e.shiftKey ? 5 : 1
    const mv = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as const)[
      e.key as 'ArrowLeft'
    ]
    if (mv) {
      e.preventDefault()
      liveChange(() => {
        f.el.x = r1(f.el.x + mv[0])
        f.el.y = r1(f.el.y + mv[1])
      })
    }
  })
  on(window, 'afterprint', () => {
    dom.printRoot.innerHTML = ''
  })
}

// Per-word style (T11c), the DOM side of editing a text in place. The editable .txt holds one span per run,
// each carrying its style as JSON in data-run. Everything is mapped by hand (no execCommand): the text the
// user typed and the current selection are read back by walking the nodes in document order, so whatever
// the browser did while typing (text in a styled span inherits its style; text it put outside any span takes
// the style of its neighbours; <br> and block elements are line breaks) turns into runs again.
import { type Piece, type Run, type RunStyle, cleanStyle, runsFromPieces } from './runs'

const BLOCK = /^(DIV|P|LI)$/

function parseStyle(s: string): RunStyle {
  try {
    return cleanStyle(JSON.parse(s) as RunStyle)
  } catch {
    return {}
  }
}

/** The pieces of the edited text, in document order. */
export function piecesOf(root: HTMLElement): Piece<Node>[] {
  const out: Piece<Node>[] = []
  let pos = 0
  let lastNl = true
  const push = (node: Node, text: string, style: RunStyle | null) => {
    out.push({ node, start: pos, text, style })
    pos += text.length
    lastNl = text.endsWith('\n')
  }
  const walk = (n: Node, style: RunStyle | null) => {
    for (const c of n.childNodes) {
      if (c.nodeType === Node.TEXT_NODE) {
        const t = (c as Text).data
        if (t) push(c, t, style)
      } else if (c instanceof HTMLElement) {
        if (c.tagName === 'BR') {
          push(c, '\n', style)
          continue
        }
        const st = c.dataset.run != null ? parseStyle(c.dataset.run) : style
        // A block after some text starts a new line (contenteditable=true fallback: Enter makes <div>s).
        if (BLOCK.test(c.tagName) && !lastNl) push(c, '\n', st)
        walk(c, st)
      }
    }
  }
  walk(root, null)
  return out
}

/** The runs of what is in the editable now. */
export const readRuns = (root: HTMLElement): Run[] => runsFromPieces(piecesOf(root))

const FOLLOWING = 4 // Node.DOCUMENT_POSITION_FOLLOWING

/** Plain-text offset of a DOM point (a selection boundary) inside root. */
export function offsetOf(pieces: readonly Piece<Node>[], container: Node, off: number): number {
  const total = pieces.reduce((n, p) => n + p.text.length, 0)
  if (container.nodeType === Node.TEXT_NODE) {
    const p = pieces.find((x) => x.node === container)
    if (p) return p.start + Math.min(off, p.text.length)
  }
  // An element point is "before child[off]", or after the container's end when off is past its children.
  const isText = container.nodeType === Node.TEXT_NODE
  const after = isText ? off > 0 : off >= container.childNodes.length
  const ref = isText || after ? container : container.childNodes[off]!
  for (const p of pieces) {
    const n = p.node as Node
    const inside = n === ref || ref.contains(n)
    const follows = !inside && !!(ref.compareDocumentPosition(n) & FOLLOWING)
    if (after ? follows : inside || follows) return p.start
  }
  return total
}

/** The [start, end) offsets of the selection when it lies inside root, else null. */
export function selectionOffsets(root: HTMLElement): [number, number] | null {
  const s = getSelection()
  if (!s?.rangeCount) return null
  const r = s.getRangeAt(0)
  if (!root.contains(r.startContainer) || !root.contains(r.endContainer)) return null
  const pieces = piecesOf(root)
  const a = offsetOf(pieces, r.startContainer, r.startOffset)
  const b = offsetOf(pieces, r.endContainer, r.endOffset)
  return a <= b ? [a, b] : [b, a]
}

/** DOM point for a plain-text offset in an editable rendered by renderEditable (text nodes only). */
function pointAt(root: HTMLElement, off: number): [Node, number] {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let pos = 0
  let last: Text | null = null
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
    if (off <= pos + n.data.length) return [n, off - pos]
    pos += n.data.length
    last = n
  }
  return last ? [last, last.data.length] : [root, 0]
}

export function selectOffsets(root: HTMLElement, a: number, b: number) {
  const s = getSelection()
  if (!s) return
  const rg = document.createRange()
  rg.setStart(...pointAt(root, a))
  rg.setEnd(...pointAt(root, b))
  s.removeAllRanges()
  s.addRange(rg)
}

/** Fills the editable with one span per run (its style in data-run and as inline CSS). */
export function renderEditable(root: HTMLElement, runs: readonly Run[], css: (r: Run) => Partial<CSSStyleDeclaration>) {
  root.replaceChildren(
    ...runs.map((r) => {
      const s = document.createElement('span')
      s.dataset.run = JSON.stringify(cleanStyle(r))
      Object.assign(s.style, css(r))
      s.textContent = r.text
      return s
    }),
  )
}

/** Inserts plain text at the selection (paste into a contenteditable=true fallback). */
export function insertPlain(text: string) {
  const s = getSelection()
  if (!s?.rangeCount) return
  const r = s.getRangeAt(0)
  r.deleteContents()
  const n = document.createTextNode(text)
  r.insertNode(n)
  r.setStartAfter(n)
  r.collapse(true)
  s.removeAllRanges()
  s.addRange(r)
}

/** Plain-text offset of the caret position under a screen point, when it falls inside root (else null). */
export function caretOffsetAt(root: HTMLElement, x: number, y: number): number | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
    caretRangeFromPoint?: (x: number, y: number) => Range | null
  }
  let node: Node | null = null,
    off = 0
  const p = d.caretPositionFromPoint?.(x, y)
  if (p) {
    node = p.offsetNode
    off = p.offset
  } else {
    const r = d.caretRangeFromPoint?.(x, y)
    if (r) {
      node = r.startContainer
      off = r.startOffset
    }
  }
  if (!node || !root.contains(node)) return null
  return offsetOf(piecesOf(root), node, off)
}

// Course text carries light HTML (<b>, <code>, <table>, <pre>, a few classes).
// Instead of dangerouslySetInnerHTML we parse it into a tiny tree and render it
// as React elements through an allowlist, so nothing outside it can ever reach
// the DOM. Pure (no DOM), so it is unit-tested in node.

export type HtmlNode =
  | string
  | { tag: string; cls?: string | undefined; fig?: string; lang?: string; children: HtmlNode[] }

const ALLOWED = new Set([
  'p',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'b',
  'strong',
  'i',
  'em',
  'code',
  'pre',
  'br',
  'div',
  'span',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'fig', // <fig id="name"> = a figure from the registry in figures.tsx (never raw SVG)
])
const VOID = new Set(['br', 'fig'])
const ALLOWED_CLASSES = new Set(['lead', 'say', 'tblw'])
/** `lang` on any tag: the foreign words of a lesson, so a screen reader changes voice. */
const LANG = /\slang\s*=\s*["']?(it|en|es|fr|de|ru|ar)\b/i

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e.startsWith('#')) {
      const cp = e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m
    }
    return ENTITIES[e.toLowerCase()] ?? m
  })
}

const TOKEN = /<(\/?)([a-z][a-z0-9]*)((?:\s[^>]*)?)>|<[^>]*>|[^<]+|</gi

function classOf(attrs: string): string | undefined {
  const m = /\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(' ' + attrs)
  const kept = (m?.[1] ?? m?.[2] ?? '').split(/\s+/).filter((c) => ALLOWED_CLASSES.has(c))
  return kept.length ? kept.join(' ') : undefined
}

/** Parse light HTML into an allowlisted tree; unknown tags are dropped (their text is kept). */
export function parseHtml(html: string): HtmlNode[] {
  const root: { children: HtmlNode[] } = { children: [] }
  const stack: { tag: string; children: HtmlNode[] }[] = [{ tag: '', children: root.children }]
  const top = () => stack[stack.length - 1] ?? { tag: '', children: root.children }
  for (const m of html.matchAll(TOKEN)) {
    const raw = m[0]
    const close = m[1]
    const name = m[2]
    const attrs = m[3]
    if (name === undefined) {
      if (raw.startsWith('<') && raw.length > 1) continue // comment / doctype / junk tag
      top().children.push(decodeEntities(raw)) // text, or a lone '<'
      continue
    }
    const tag = name.toLowerCase()
    if (!ALLOWED.has(tag)) continue
    if (close) {
      const i = stack.map((s) => s.tag).lastIndexOf(tag)
      if (i > 0) stack.length = i
      continue
    }
    const lang = LANG.exec(' ' + (attrs ?? ''))?.[1]?.toLowerCase()
    const node: Exclude<HtmlNode, string> = {
      tag,
      cls: classOf(attrs ?? ''),
      ...(lang ? { lang } : {}),
      children: [],
    }
    if (tag === 'fig') {
      const id = /\sid\s*=\s*"([a-z0-9-]+)"/i.exec(' ' + (attrs ?? ''))?.[1]
      if (!id) continue
      node.fig = id
    }
    top().children.push(node)
    if (!VOID.has(tag)) stack.push(node)
  }
  return root.children
}

// Russian and Arabic are the two course languages a script gives away; a run may hold spaces and punctuation inside.
const CYR = '\\u0400-\\u052F\\u0301'
const ARA = '\\u0600-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFC'
const run = (letters: string) => `[${letters}]+(?:[\\s,.!?;:«»–-]+[${letters}]+)*`
const SCRIPTS = new RegExp(`(${run(CYR)})|(${run(ARA)})`, 'g')

/** The text cut at its Russian and Arabic runs, each with its language. */
export function scriptRuns(text: string): { text: string; lang?: 'ru' | 'ar' }[] {
  const out: { text: string; lang?: 'ru' | 'ar' }[] = []
  let at = 0
  for (const m of text.matchAll(SCRIPTS)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) })
    out.push({ text: m[0], lang: m[1] ? 'ru' : 'ar' })
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ text: text.slice(at) })
  return out
}

/** Plain text of a fragment (for aria-labels and tests). */
export function htmlToText(html: string): string {
  const walk = (nodes: HtmlNode[]): string => nodes.map((n) => (typeof n === 'string' ? n : walk(n.children))).join('')
  return walk(parseHtml(html))
}

/** Text of every <h3> in document order: the lesson's jump list (HtmlText numbers them the same way). */
export function headingsOf(html: string): string[] {
  const out: string[] = []
  const text = (nodes: HtmlNode[]): string => nodes.map((n) => (typeof n === 'string' ? n : text(n.children))).join('')
  const walk = (nodes: HtmlNode[]) => {
    for (const n of nodes) {
      if (typeof n === 'string') continue
      if (n.tag === 'h3') out.push(text(n.children).trim())
      else walk(n.children)
    }
  }
  walk(parseHtml(html))
  return out
}

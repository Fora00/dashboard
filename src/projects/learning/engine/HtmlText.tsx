import { createElement, Fragment, type ReactNode } from 'react'
import { parseHtml, scriptRuns, type HtmlNode } from './html'
import { figures } from '../figures/figures'

/** Russian and Arabic words carry their language, so a screen reader does not read them with the Italian voice. */
function withLang(text: string, key: number): ReactNode {
  const runs = scriptRuns(text)
  if (!runs.some((r) => r.lang)) return text
  return (
    <Fragment key={key}>
      {runs.map((r, i) =>
        r.lang ? (
          <span key={i} lang={r.lang}>
            {r.text}
          </span>
        ) : (
          r.text
        ),
      )}
    </Fragment>
  )
}

// `anchors` numbers the <h3>s (same order as headingsOf) so the jump list can scroll to them. `boxed`: already inside
// a scroll box; any other table gets one here, so a wide table never moves the page and authors cannot forget it.
function render(nodes: HtmlNode[], anchors?: { prefix: string; n: number }, boxed = false): ReactNode[] {
  return nodes.map((n, i) => {
    if (typeof n === 'string') return withLang(n, i)
    if (n.tag === 'fig')
      return figures[n.fig ?? ''] ? (
        <figure key={i} className="learning-fig">
          {figures[n.fig ?? '']}
        </figure>
      ) : null
    const inBox = boxed || (n.cls?.split(' ').includes('tblw') ?? false)
    const el = createElement(
      n.tag,
      {
        key: i,
        className: n.cls,
        lang: n.lang,
        ...(anchors && n.tag === 'h3' ? { id: `${anchors.prefix}${anchors.n++}`, tabIndex: -1 } : {}),
      },
      ...(n.tag === 'br' ? [] : render(n.children, n.tag === 'h3' ? undefined : anchors, inBox)),
    )
    return n.tag === 'table' && !inBox ? (
      <div key={i} className="tblw">
        {el}
      </div>
    ) : (
      el
    )
  })
}

/** Course HTML as React elements (allowlisted, never innerHTML). `block` wraps it with lesson typography. */
export function HtmlText({
  html,
  block = false,
  anchorPrefix,
}: {
  html: string
  block?: boolean
  anchorPrefix?: string
}) {
  const content = render(parseHtml(html), anchorPrefix ? { prefix: anchorPrefix, n: 0 } : undefined)
  return block ? <div className="learning-html">{content}</div> : <>{content}</>
}

import { describe, expect, it } from 'vitest'
import { decodeEntities, headingsOf, htmlToText, parseHtml, scriptRuns } from './html'

describe('parseHtml', () => {
  it('keeps allowlisted tags and the three known classes', () => {
    expect(parseHtml('<div class="say foo"><b>x</b></div>')).toEqual([
      { tag: 'div', cls: 'say', children: [{ tag: 'b', cls: undefined, children: ['x'] }] },
    ])
  })

  it('drops scripts, handlers and unknown attributes, keeping only safe text', () => {
    const nodes = parseHtml(
      '<p onclick="x()" style="a:b">hi<script>alert(1)</script><img src=x onerror=y><a href="javascript:z">l</a></p>',
    )
    expect(JSON.stringify(nodes)).not.toMatch(/onclick|style|onerror|href|<script|<img/)
    expect(htmlToText('<p>hi<script>alert(1)</script></p>')).toBe('hialert(1)')
  })

  it('turns <fig id> into a registry reference and drops anything else', () => {
    expect(parseHtml('<fig id="light">')).toEqual([{ tag: 'fig', cls: undefined, fig: 'light', children: [] }])
    expect(parseHtml('<fig>')).toEqual([])
    expect(JSON.stringify(parseHtml('<fig id="x&quot; onload=y">'))).not.toMatch(/onload/)
  })

  it('keeps a known lang, drops any other', () => {
    expect(parseHtml('<i lang="es">hola</i><i lang="xx">x</i>')).toEqual([
      { tag: 'i', lang: 'es', children: ['hola'] },
      { tag: 'i', children: ['x'] },
    ])
  })

  it('handles <br>, stray closers and a lone <', () => {
    expect(htmlToText('a<br>b</i>c')).toBe('abc')
  })
})

describe('decodeEntities', () => {
  it('decodes named and numeric entities, leaves unknown ones', () => {
    expect(decodeEntities('a &amp; b &lt;c&gt; &#39;d&#39; &#x41; &bogus;')).toBe("a & b <c> 'd' A &bogus;")
  })
})

describe('headingsOf', () => {
  it('lists the h3 texts in order, nested ones included, h4 ignored', () => {
    const html = '<h3>Uno <b>bis</b></h3><p>x</p><div><h3>Due</h3></div><h4>no</h4><h3> Tre </h3>'
    expect(headingsOf(html)).toEqual(['Uno bis', 'Due', 'Tre'])
  })
})

describe('scriptRuns', () => {
  it.each([
    ['solo italiano', [{ text: 'solo italiano' }]],
    ['Он до́ма, да [ON]', [{ text: 'Он до́ма, да', lang: 'ru' }, { text: ' [ON]' }]],
    ['casa = بَيْت كَبِير.', [{ text: 'casa = ' }, { text: 'بَيْت كَبِير', lang: 'ar' }, { text: '.' }]],
  ])('%s', (text, runs) => {
    expect(scriptRuns(text)).toEqual(runs)
  })
})

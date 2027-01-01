// SAT (Società Alpinisti Tridentini): the outings (tipo=0) and the other events
// and courses (tipo=1) of all its sections, in the two fragments that
// sat.tn.it/programma-gite and /eventi-sezioni load. Nothing but: a month heading ("Gennaio
// 2027"), a day line ("9 gennaio:", "Dal 29 gennaio al 14 marzo:") and its items,
// "TITLE - PLACE - TYPE . Sezione Cavalese". No time of day, so all-day. The sections
// fill them in during the year: an empty list ("Nessun elemento inserito") is normal.
// robots.txt: 404, all allowed (checked 2027-01-01).
import type { Adapter, AdapterContext, RawEvent } from '../types.ts'
import { absUrl, htmlToText, titleCase } from '../text.ts'
import { MONTHS_IT, dateToIso } from '../time.ts'

const FRAGMENT = 'https://piattaforma.sat.tn.it/ws/website/ProgrammaAttivitaSoci/getframe.ashx?tipo='
const PAGES = ['https://www.sat.tn.it/programma-gite/', 'https://www.sat.tn.it/eventi-sezioni/'] as const

/** "9 gennaio:" or "Dal 29 gennaio al 14 marzo:" under "Gennaio 2027" → first and last day; an end before the start is next year's. */
export function parseDays(line: string, heading: string): [string, string] | null {
  const year = Number(/\b(20\d\d)\b/.exec(heading)?.[1])
  const headMonth = MONTHS_IT.findIndex((m) => heading.toLowerCase().includes(m))
  const days = [...line.toLowerCase().matchAll(/(\d{1,2})°?(?:\s+([a-z]+))?/g)].map((m) => ({
    d: Number(m[1]),
    m: MONTHS_IT.indexOf(m[2] ?? ''),
  }))
  const [from, to = from] = days
  if (!year || headMonth < 0 || !from || !to || days.length > 2) return null
  // "Dal 5 al 7 marzo": the first day borrows the month.
  const last = to.m < 0 ? headMonth : to.m
  const first = from.m < 0 ? last : from.m
  const ymd = (y: number, m: number, d: number) =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const start = ymd(year, first, from.d)
  const end = ymd(year, last, to.d)
  return [start, end < start ? ymd(year + 1, last, to.d) : end]
}

/** Titles typed in capitals, also with a stray lowercase word ("cap."). */
function calm(title: string): string {
  const upper = title.match(/\p{Lu}/gu)?.length ?? 0
  return upper > (title.match(/\p{Ll}/gu)?.length ?? 0) ? titleCase(title) : title
}

export function parseFragment(html: string, tipo: 0 | 1): RawEvent[] {
  const out: RawEvent[] = []
  let heading = ''
  let days: [string, string] | null = null
  const pieces = /fusion-toggle-heading">([^<]*)<|<p[^>]*><strong>([^<]*):<\/strong><\/p>|<li[^>]*>([\s\S]*?)<\/li>/g
  for (const [, month, line, item] of html.matchAll(pieces)) {
    if (month !== undefined) heading = month
    else if (line !== undefined) days = parseDays(line, heading)
    else if (item !== undefined && days) {
      const text = htmlToText(/<p>([\s\S]*?)<\/p>/.exec(item)?.[1])
      const m = /^(.*?)\s*\.\s*Sezione\s+(.+)$/.exec(text)
      const parts = (m?.[1] ?? text).split(' - ').map((p) => p.trim())
      const type = parts.length > 2 ? (parts.pop() ?? '') : ''
      const place = parts.length > 1 ? (parts.pop() ?? '') : ''
      const title = calm(parts.join(' - '))
      const section = m?.[2]?.trim() ?? ''
      // "Info e dettagli" is the section's page; "Locandina" a PDF whose address changes at every load.
      const info = [...item.matchAll(/href="([^"]+)"/g)].map((a) => a[1] ?? '').find((u) => !u.includes('downloadDoc'))
      out.push({
        nativeId: `${tipo}|${section}|${title}|${days[0]}`,
        title,
        start: dateToIso(days[0]),
        end: days[1] === days[0] ? null : dateToIso(days[1]),
        allDay: true,
        venue: place || null,
        // The section's town is where it starts; the place is often a mountain.
        city: section || 'Trento',
        url: absUrl(info, PAGES[tipo]) ?? PAGES[tipo],
        description: section ? `Sezione SAT di ${section}. Iscrizioni e ritrovo: chiedere alla sezione.` : '',
        ...(tipo === 0 || /sportiv/i.test(type) ? { categoryHint: 'outdoor' as const } : {}),
        tagText: type,
      })
    }
  }
  return out
}

async function run(ctx: AdapterContext): Promise<RawEvent[]> {
  const out: RawEvent[] = []
  for (const tipo of [0, 1] as const) {
    const { text } = await ctx.fetchText(`${FRAGMENT}${tipo}`)
    const events = parseFragment(text, tipo)
    if (!events.length && !text.includes('Nessun elemento inserito')) throw new Error(`tipo=${tipo}: unknown format`)
    out.push(...events)
  }
  return out
}

export const sat: Adapter = { id: 'sat', name: 'SAT', defaultCategory: 'other', mayBeEmpty: true, run }

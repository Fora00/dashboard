// A trip's personal plan, from a .json file (version 1):
// { "version": 1, "trip": "ferrara", "date": "YYYY-MM-DD",
//   "plan": [{ "time": "HH:MM", "title": "", "note": "", "link": "" }], "notes": [""] }
// A link can carry the same file: #/viaggi/<trip>?piano=<the JSON, deflate-raw, base64url>. It sits after the #, so the
// browser never sends it to the server.
// time, note, link and notes are optional. It stays on this device: never synced, never sent. Pure: no React, no Dexie.

import type { TripPlan, TripPlanStep } from '../../lib/db'
import { isDateKey } from '../../lib/dates'

const MAX_ITEMS = 100
const MAX_TEXT = 1000

const fail = (message: string): never => {
  throw new Error(message)
}

function textOf(raw: unknown, where: string): string {
  if (raw === undefined || raw === null) return ''
  if (typeof raw !== 'string') return fail(`${where}: deve essere un testo.`)
  if (raw.length > MAX_TEXT) return fail(`${where}: è troppo lungo (massimo ${MAX_TEXT} caratteri).`)
  return raw.trim()
}

function listOf(raw: unknown, where: string): unknown[] {
  if (!Array.isArray(raw)) return fail(`“${where}” deve essere un elenco.`)
  return raw.length > MAX_ITEMS ? fail(`“${where}” ha più di ${MAX_ITEMS} voci.`) : raw
}

/** Only web links: anything else (javascript:, file:, a bare word) is refused. */
function linkOf(raw: unknown, where: string): string {
  const link = textOf(raw, where)
  if (link && !(/^https?:\/\//i.test(link) && URL.canParse(link)))
    fail(`${where}: deve iniziare con http:// o https://.`)
  return link
}

function stepOf(raw: unknown, i: number): TripPlanStep {
  const where = `Programma, voce ${i + 1}`
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail(`${where}: non è scritta bene.`)
  const r = raw as Record<string, unknown>
  const title = textOf(r.title, `${where}, titolo`) || fail(`${where}: manca il titolo.`)
  const time = textOf(r.time, `${where}, ora`)
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail(`${where}: l’ora va scritta come 09:30.`)
  const note = textOf(r.note, `${where}, nota`)
  const link = linkOf(r.link, `${where}, link`)
  return { title, ...(time && { time }), ...(note && { note }), ...(link && { link }) }
}

/** The plan in a file's text, for the trip `id`; throws an Error in plain Italian when something is wrong. */
export function parseTripPlan(text: string, id: string): TripPlan {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return fail('Il file non è un JSON leggibile.')
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return fail('Il file non contiene un programma di viaggio.')
  const r = raw as Record<string, unknown>
  if (r.version !== 1) fail('Il file non è nella versione 1.')
  if (r.trip !== id) fail(`Il file non è per questo viaggio: “trip” deve essere “${id}”.`)
  const date = isDateKey(r.date) ? r.date : fail('La data manca o è sbagliata: va scritta come 2030-05-20.')
  return {
    id,
    date,
    plan: listOf(r.plan, 'plan').map(stepOf),
    notes: (r.notes === undefined ? [] : listOf(r.notes, 'notes'))
      .map((n, i) => textOf(n, `Nota ${i + 1}`))
      .filter(Boolean),
  }
}

/** The file's text inside a link's `piano`; throws an Error in plain Italian when it cannot be read. */
export async function unpackTripPlan(packed: string): Promise<string> {
  try {
    const bytes = Uint8Array.from(atob(packed.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    return await new Response(stream).text()
  } catch {
    return fail('Il programma nel link non si legge: forse il link è stato tagliato. Chiedi il file .json.')
  }
}

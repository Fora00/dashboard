// HB-AUTO2: `npm run sync:auto:link` end to end, on invented files in a temp folder: the printed hub link
// decodes back to the merged days, a missing file is skipped with one line, and --changed sends only what
// changed (plus today and yesterday) and nothing on a second run.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { dayKey, addDays } from '../src/lib/dates.ts'
import { parseHubParams } from '../src/projects/import/hubLink.ts'
import { decodeAutoParam } from '../src/projects/life/model/autoDays.ts'

const today = dayKey(new Date())
const old = '2026-11-02'
let dir = ''

function run(...args: string[]): string {
  return execFileSync(
    process.execPath,
    ['--disable-warning=ExperimentalWarning', join(import.meta.dirname, 'life-auto-link.ts'), ...args],
    { encoding: 'utf8' },
  )
}

async function linkDays(out: string) {
  const url = out.split('\n').find((l) => l.includes('#/import?'))
  if (!url) return null
  const sections = parseHubParams(new URLSearchParams(url.slice(url.indexOf('?') + 1)))
  const r = await decodeAutoParam(sections[0]!.parts[0]!)
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r.days
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'auto-link-'))
})
afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('sync:auto:link', () => {
  it('prints counts and a link carrying both files merged by day; skips a missing file', async () => {
    const sessions = join(dir, 'sessions.json')
    writeFileSync(sessions, JSON.stringify({ version: 1, kind: 'sessions', today, days: { [old]: { climb: 2 } } }))
    const reach = join(dir, 'reach.json')
    writeFileSync(reach, JSON.stringify({ version: 1, kind: 'reach', today, days: { [old]: 3, [today]: 1 } }))
    const out = run('--sessions', sessions, '--reach', reach)
    expect(out).toContain(
      'Abitudini automatiche: 2 giorni, sessioni: 1 gg (arrampicata 2, corsa 0), chat: 2 gg (4 persone)',
    )
    expect(await linkDays(out)).toEqual([
      { date: old, data: { climb: 2, run: 0, reach: 3 } },
      { date: today, data: { reach: 1 } },
    ])
    const only = run('--sessions', join(dir, 'missing.json'), '--reach', reach)
    expect(only).toContain('Sessioni Notion: file non trovato, saltato.')
    expect((await linkDays(only))?.map((d) => d.date)).toEqual([old, today])
  })

  it('--changed: first run sends everything, then only changes plus today and yesterday', async () => {
    const reach = join(dir, 'reach.json')
    const sessions = join(dir, 'sessions.json')
    const write = (days: Record<string, number>, s: Record<string, { climb?: number; run?: number }>) => {
      writeFileSync(reach, JSON.stringify({ version: 1, kind: 'reach', today, days }))
      writeFileSync(sessions, JSON.stringify({ version: 1, kind: 'sessions', today, days: s }))
    }
    write({ [old]: 3, [today]: 1 }, { [old]: { run: 1 } })
    const first = await linkDays(run('--sessions', sessions, '--reach', reach, '--changed'))
    expect(first?.map((d) => d.date)).toEqual([old, addDays(today, -1), today])
    // Nothing changed: today and yesterday are still resent (sessions as 0, reach as it is).
    const second = await linkDays(run('--sessions', sessions, '--reach', reach, '--changed'))
    expect(second).toEqual([
      { date: addDays(today, -1), data: { climb: 0, run: 0 } },
      { date: today, data: { climb: 0, run: 0, reach: 1 } },
    ])
    // The old session was unticked in Notion: that day goes back to 0.
    write({ [old]: 3, [today]: 2 }, {})
    const third = await linkDays(run('--sessions', sessions, '--reach', reach, '--changed'))
    expect(third?.find((d) => d.date === old)).toEqual({ date: old, data: { climb: 0, run: 0 } })
  })
})

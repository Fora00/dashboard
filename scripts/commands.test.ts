import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALIASES, COMMANDS, helpText } from './commands.ts'

const scripts: Record<string, string> = JSON.parse(
  readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'),
).scripts

describe('commands registry (npm run help)', () => {
  it('lists every package.json script, as a command or an old name', () => {
    const known = new Set([...COMMANDS.map((c) => c.name), ...Object.keys(ALIASES)])
    expect(Object.keys(scripts).filter((s) => !known.has(s))).toEqual([])
  })

  it('lists no command that package.json lacks', () => {
    expect(COMMANDS.map((c) => c.name).filter((n) => !(n in scripts))).toEqual([])
    expect(Object.keys(ALIASES).filter((n) => !(n in scripts))).toEqual([])
  })

  it('has no duplicate names', () => {
    const names = COMMANDS.map((c) => c.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('runs exactly the new command under each old name', () => {
    for (const [old, now] of Object.entries(ALIASES)) expect(scripts[old], old).toBe(scripts[now])
  })

  it('runs each sync:<step> as sync --only <step>', () => {
    const steps = ['pull', 'soldi', 'engines', 'sites', 'things', 'screen', 'auto', 'check']
    for (const step of steps) expect(scripts[`sync:${step}`], step).toBe(`${scripts.sync} --only ${step}`)
    expect(scripts['sync:habits']).toBe(`${scripts.sync} --only screen,auto`)
  })

  it('names every data-moving command sync:*', () => {
    for (const c of COMMANDS.filter((x) => x.group !== 'Sviluppo' && x.group !== 'Manutenzione'))
      if (c.name !== 'help') expect(c.name, c.name).toMatch(/^sync(:|$)/)
  })

  it('prints every command in the full help, only the owner groups by default', () => {
    const all = helpText(true)
    for (const c of COMMANDS) expect(all).toContain(c.name)
    const short = helpText()
    expect(short).toContain('sync:habits')
    expect(short).not.toContain('sync:soldi:link')
    expect(short).not.toContain('db:types')
  })
})

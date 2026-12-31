// The one way the scripts read from (and, for the pantry, write to) the hosted
// Supabase project: `supabase db query`, through the CLI's own login.
//
// The CLI prints two shapes: a bare array from a plain terminal, and an object
// with "rows" ({ boundary, rows, warning }) when an agent session runs it.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const DASH = join(import.meta.dirname, '..')

/** The rows in the CLI's output, either shape, whatever it printed around them. */
export function parseRows(out: string): Record<string, unknown>[] {
  for (const { index } of out.matchAll(/[[{]/g)) {
    const end = out.lastIndexOf(out[index] === '[' ? ']' : '}')
    let parsed: unknown
    try {
      parsed = JSON.parse(out.slice(index, end + 1))
    } catch {
      continue
    }
    const rows = Array.isArray(parsed) ? parsed : (parsed as { rows?: unknown }).rows
    if (Array.isArray(rows)) return rows as Record<string, unknown>[]
  }
  throw new Error('unexpected CLI output (no rows)')
}

/** Read-only unless `--yes` is asked for (a write: there is no terminal to confirm in). Throws when the CLI fails. */
export function supabaseRows(sql: string, mode: '--read-only' | '--yes' = '--read-only'): Record<string, unknown>[] {
  const out = execFileSync('npx', ['supabase', 'db', 'query', '--remote', mode, '-o', 'json', sql], {
    cwd: DASH,
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return parseRows(out)
}

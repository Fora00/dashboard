// The deploy workflow's guards on public/events.json (.github/workflows/_site.yml),
// as a script so they can be read and tested. Zero dependencies.
//
//   node scripts/events/filecheck.ts reuse   [file]  after fetching the published file:
//       exit 1 when it is not a usable schemaVersion 1 file (the workflow then
//       crawls instead); else print "Reusing published events.json (N events)"
//       and its age, with a warning when it is over STALE_DAYS old.
//   node scripts/events/filecheck.ts require [file]  before the build: exit 1 with
//       an error annotation when it is missing, invalid or empty.
//
// Lines also go to $GITHUB_STEP_SUMMARY when set. `file` defaults to public/events.json.
import { appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Over this many days old, a reused file gets a warning (the daily crawl has not published). */
export const STALE_DAYS = 3

/** schemaVersion 1, `events` and `sources` arrays, at least one event. */
export function isUsable(d: unknown): d is { events: unknown[]; sources: unknown[]; generatedAt?: unknown } {
  if (!d || typeof d !== 'object') return false
  const o = d as Record<string, unknown>
  return o.schemaVersion === 1 && Array.isArray(o.events) && Array.isArray(o.sources) && o.events.length > 0
}

/**
 * The age line of a reused file and its warning, if any. `generatedAt`
 * missing or unparsable: only a warning, the deploy goes on.
 */
export function ageReport(generatedAt: unknown, now: number): { line: string | null; warning: string | null } {
  const t = typeof generatedAt === 'string' ? Date.parse(generatedAt) : Number.NaN
  if (!Number.isFinite(t)) {
    return { line: null, warning: '::warning title=Reused events.json has no generatedAt::cannot tell how old it is' }
  }
  const days = (now - t) / 864e5
  const line = `events.json generatedAt ${String(generatedAt)} (${days.toFixed(1)} days old)`
  const warning =
    days > STALE_DAYS
      ? `::warning title=Reused events.json is stale::${line}; the daily crawl (crawl.yml) has not published for over ${STALE_DAYS} days`
      : null
  return { line, warning }
}

function summary(line: string): void {
  const path = process.env.GITHUB_STEP_SUMMARY
  if (path) appendFileSync(path, `${line}\n`)
}

function read(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function main(argv: string[]): number {
  const [mode, file = 'public/events.json'] = argv
  const data = read(file)
  if (mode === 'require') {
    if (!isUsable(data)) {
      console.error('::error title=events.json rejected::missing, not schemaVersion 1, or 0 events')
      return 1
    }
    console.log(`${data.events.length} events`)
    return 0
  }
  if (mode === 'reuse') {
    if (!isUsable(data)) return 1
    const reusing = `Reusing published events.json (${data.events.length} events)`
    console.log(reusing)
    summary(reusing)
    // Stale check (warning only, the deploy goes on): the reused file is as
    // old as the last successful crawl-deploy; nothing is rewritten.
    try {
      const { line, warning } = ageReport(data.generatedAt, Date.now())
      if (line) {
        console.log(line)
        summary(line)
      }
      if (warning) console.log(warning)
    } catch {
      console.log('::warning title=events.json age check failed::could not read generatedAt')
    }
    return 0
  }
  console.error('usage: filecheck.ts reuse|require [file]')
  return 2
}

// Run as a script (not when a test imports it).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exit(main(process.argv.slice(2)))

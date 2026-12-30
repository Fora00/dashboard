// KS4: what the chunked `sync:<kind>:link` scripts share (soldi, patrimonio,
// transazioni, screen, auto): their flags, the error exit, and the output of
// the parts (queued for `npm run sync:open`, opened in Chrome, or printed).
//
//   [file] [--since X] [--changed] [--open | --queue] [--<flag> value]
import { execFileSync } from 'node:child_process'
import type { HubKindId } from '../src/projects/import/hubLink.ts'
import { queuePart } from './importQueue.ts'

export interface LinkArgs {
  /** The first argument that is not a flag or a flag's value, else the default. */
  file: string
  since: string | undefined
  onlyChanged: boolean
  open: boolean
  queue: boolean
  /** The value after a flag (e.g. --sessions FILE). */
  valueOf: (flag: string) => string | undefined
}

/** Reads the flags; exits 1 when --since is not valid (`isSince`, `sinceHint` e.g. 'YYYY-MM'). */
export function linkArgs(
  defaultFile: string,
  isSince: (v: unknown) => boolean,
  sinceHint: string,
  valueFlags: readonly string[] = [],
): LinkArgs {
  const args = process.argv.slice(2)
  const valueOf = (flag: string) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : undefined
  }
  const since = valueOf('--since')
  if (args.includes('--since') && !isSince(since)) {
    const what = sinceHint.length === 7 ? 'a month' : 'a day'
    fail([`--since needs ${what}: --since ${sinceHint}`])
  }
  const taken = new Set(['--since', ...valueFlags].map((f) => args.indexOf(f) + 1).filter((i) => i > 0))
  const file = args.find((a, i) => !a.startsWith('--') && !taken.has(i)) ?? defaultFile
  return {
    file,
    since,
    onlyChanged: args.includes('--changed'),
    open: args.includes('--open'),
    queue: args.includes('--queue'),
    valueOf,
  }
}

/** Prints one error per line and exits 1. */
export function fail(errors: readonly string[]): never {
  console.error(errors.join('\n'))
  process.exit(1)
}

/** Runs the chunking; a thrown error (a day or month too big for a link) exits 1 (through `onFail`). */
export async function chunksOrFail<T>(
  make: () => Promise<T>,
  onFail: (errors: readonly string[]) => never = fail,
): Promise<T> {
  try {
    return await make()
  } catch (err) {
    onFail([err instanceof Error ? err.message : String(err)])
  }
}

export interface LinkPart {
  /** The import queue's `d`. */
  param: string
  /** First and last day or month the part carries. */
  from: string
  to: string
  /** The hub or page link for this part. */
  url: () => string | Promise<string>
}

/**
 * Queues the parts (one summary line), or prints / opens each link with a
 * "# i/n: from → to" header when there are several. `note` (e.g. "3 mesi
 * cambiati") goes in the summary.
 */
export async function emitParts(
  label: string,
  kind: HubKindId,
  parts: readonly LinkPart[],
  args: Pick<LinkArgs, 'open' | 'queue'>,
  note: string | null = null,
): Promise<void> {
  if (args.queue) {
    for (const p of parts) queuePart(kind, p.param)
    const n = parts.length > 1 ? ` (${parts.length} parti)` : ''
    console.log(`${label}: ${note ? `${note}, ` : ''}in coda${n} (npm run sync:open).`)
    return
  }
  if (note) console.log(`${label}: ${note}.`)
  for (const [i, p] of parts.entries()) {
    if (parts.length > 1) console.log(`# ${i + 1}/${parts.length}: ${p.from} → ${p.to}`)
    const url = await p.url()
    if (args.open) {
      execFileSync('open', ['-a', 'Google Chrome', url])
      console.log(`aperto in Chrome: ${p.from} → ${p.to}`)
    } else console.log(url)
  }
}

/** "1 mese cambiato (da 2026-11)" / "3 mesi cambiati (da 2026-10)". */
export const changedMonthsNote = (changed: readonly string[]) =>
  `${changed.length} ${changed.length === 1 ? 'mese cambiato' : 'mesi cambiati'} (da ${changed[0]})`

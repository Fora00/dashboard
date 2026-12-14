// Refreshes the data of the automatic habits in one go (HB-AUTO, owner 14/12/2026: "un solo comando"):
//
//   npm run life:auto-refresh -- [--no-open]
//
// 1. the owner's Mac-side collectors in ~/life/_sync (read-only on their sources, counts only):
//    screentime.py (screen time per day), notion-sessions.py export (sport sessions done per day),
//    chats-reach.py export (people reached per day);
// 2. queues what changed: life:screen-link --changed --queue, life:auto-link --changed --queue;
// 3. opens the import page (import:open) unless --no-open (the daily /oggi opens one page at the end).
// A step that fails says so in one line and the others still run. Prints only step names, counts and
// errors from the steps, never personal data. Nothing is written to the dashboard without the Importa tap.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const open = !process.argv.slice(2).includes('--no-open')
const life = join(homedir(), 'life')
const repo = join(import.meta.dirname, '..')

interface Step {
  label: string
  cmd: string
  args: string[]
  cwd: string
}

const steps: Step[] = [
  { label: 'Tempo schermo', cmd: join(life, '_sync/screentime.py'), args: [], cwd: life },
  { label: 'Sessioni Notion', cmd: 'python3', args: ['_sync/notion-sessions.py', 'export'], cwd: life },
  { label: 'Chat', cmd: 'python3', args: ['_sync/chats-reach.py', 'export'], cwd: life },
  {
    label: 'Coda schermo',
    cmd: 'npm',
    args: ['run', '--silent', 'life:screen-link', '--', '--changed', '--queue'],
    cwd: repo,
  },
  {
    label: 'Coda automatiche',
    cmd: 'npm',
    args: ['run', '--silent', 'life:auto-link', '--', '--changed', '--queue'],
    cwd: repo,
  },
  ...(open ? [{ label: 'Import', cmd: 'npm', args: ['run', '--silent', 'import:open'], cwd: repo }] : []),
]

if (!existsSync(life)) {
  console.error('~/life non trovato: questo comando gira solo sul Mac.')
  process.exit(1)
}

let failed = 0
for (const s of steps) {
  const r = spawnSync(s.cmd, s.args, { cwd: s.cwd, encoding: 'utf8' })
  const out = `${r.stdout ?? ''}`.trim().split('\n').filter(Boolean)
  if (r.status === 0) {
    console.log(`✓ ${s.label}${out.length ? `: ${out[out.length - 1]}` : ''}`)
  } else {
    failed++
    const err = `${r.stderr ?? ''}${r.error ? String(r.error) : ''}`.trim().split('\n').filter(Boolean)
    console.log(`✗ ${s.label}: ${err[err.length - 1] ?? out[out.length - 1] ?? `uscita ${r.status}`}`)
  }
}
process.exit(failed ? 1 : 0)

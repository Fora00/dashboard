// Checks that the vault notes named by the bundled courses exist: each module's `notes` and the
// course `references` that point into the vault. Only looks at names, never opens a note.
// Runs on the owner's Mac only: the vault never leaves it, so it is no part of `npm run check` or CI.
//   npm run courses:vault-check
import { statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const VAULT = '~/Dev/personal/personal-work-learning/'
const root = VAULT.replace('~', homedir())

if (process.env.CI) {
  console.error('courses:vault-check runs only on the Mac, never in CI.')
  process.exit(1)
}
if (!statSync(root, { throwIfNoEntry: false })) {
  console.error(`Vault not found: ${VAULT}`)
  process.exit(1)
}

/** What is wrong with a path, or undefined. A folder ends with "/", a note with ".md". */
function problem(path) {
  if (/^[/~]|[*<>]|(^|\/)\.\.(\/|$)/.test(path)) return 'not a path from the vault root'
  const folder = path.endsWith('/')
  if (!folder && !path.endsWith('.md')) return 'neither a note (.md) nor a folder (/)'
  const stat = statSync(join(root, path), { throwIfNoEntry: false })
  return stat && (folder ? stat.isDirectory() : stat.isFile()) ? undefined : 'not found'
}

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { courses } = await server.ssrLoadModule('/src/projects/learning/courses/index.ts')
  const named = courses.flatMap((c) => [
    ...c.modules.flatMap((m) => (m.notes ?? []).map((path) => ({ where: `${c.id}/${m.id}`, path }))),
    ...(c.references ?? [])
      .filter((r) => r.path.startsWith(VAULT))
      .map((r) => ({ where: `${c.id} (references)`, path: r.path.slice(VAULT.length) })),
  ])
  const wrong = named.map((n) => ({ ...n, problem: problem(n.path) })).filter((n) => n.problem)
  for (const n of wrong) console.log(`${n.where}: ${n.path}: ${n.problem}`)
  console.log(`${named.length} links, ${new Set(named.map((n) => n.path)).size} paths, ${wrong.length} wrong`)
  if (wrong.length || !named.length) process.exitCode = 1
} finally {
  await server.close()
}

#!/usr/bin/env node
// Stamps out the files for a new dashboard subproject, automating steps 4-6
// of docs/NEW_PROJECT.md (the sync wrapper, the SQL migration, the page). The
// remaining steps (registry entry, route, db.ts edits) touch files that
// already exist and are too fragile to rewrite generically, so this script
// prints them as paste-ready TODOs instead of editing anything.
//
// Usage: npm run new-project -- <id> [--synced] [--shared] [--name <Name>]
//   [--emoji <emoji>] [--area <area>] [--icon <lucide-name>] [--color <#hex>]
// (the "--" is required so npm forwards the flags instead of eating them)

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

function usage() {
  console.log(`Usage: npm run new-project -- <id> [--synced] [--shared] [--name <Name>]
                         [--emoji <emoji>] [--area <area>] [--icon <lucide-name>] [--color <#hex>]

  IMPORTANT: the "--" before <id> is required. Without it, npm itself
  swallows "--synced"/"--name"/"--emoji" as (unknown) npm config flags
  instead of passing them to this script — you'll silently get a local-only
  page with the default 📦 emoji and no error beyond an "npm warn".

  <id>        kebab-case project id, e.g. "reading" (required)
  --synced    also generate a cloud-sync wrapper + SQL migration
  --shared    guests can be invited (default: private, the owner only)
  --name      override the derived PascalCase component name (default: derived from <id>)
  --emoji     override the default placeholder emoji (default: 📦)
  --area      home section: utility | casa | organizzazione | sport | svago (default: utility)
  --icon      Lucide icon name (default: folder); if missing from
              src/components/projectIcons.ts it falls back to the emoji until added
  --color     #rrggbb dot colour on the icon tile (default: #6366f1)

Generates (never overwrites, never edits an existing file):
  src/projects/<id>/<Name>.tsx
  src/lib/<id>Sync.ts                 (only with --synced)
  supabase/migrations/<timestamp>_<id>.sql   (only with --synced)

Everything else (registry entry, route, db.ts edits) is printed as a
paste-ready TODO list — see docs/NEW_PROJECT.md for the full 7-step recipe
this automates (steps 4-6 are generated, 1/2/3/7 are printed/manual).`)
}

// --- arg parsing -------------------------------------------------------------

function parseArgs(argv) {
  let synced = false
  let shared = false
  let name = null
  let emoji = null
  let area = null
  let icon = null
  let color = null
  const positional = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--synced') {
      synced = true
    } else if (a === '--shared') {
      shared = true
    } else if (a === '--name') {
      name = argv[++i]
    } else if (a === '--emoji') {
      emoji = argv[++i]
    } else if (a === '--area') {
      area = argv[++i]
    } else if (a === '--icon') {
      icon = argv[++i]
    } else if (a === '--color') {
      color = argv[++i]
    } else if (a.startsWith('--')) {
      console.error(`error: unknown flag "${a}"`)
      process.exit(1)
    } else {
      positional.push(a)
    }
  }
  return { id: positional[0], synced, shared, name, emoji, area, icon, color }
}

// --- naming helpers ----------------------------------------------------------

const KEBAB_RE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

export const AREAS = ['utility', 'casa', 'organizzazione', 'sport', 'svago']
const HEX_RE = /^#[0-9a-fA-F]{6}$/

// Validates --area/--color and fills the defaults. Returns { area, icon, color }
// or { error }.
export function resolveLook({ area, icon, color }) {
  const a = area || 'utility'
  if (!AREAS.includes(a))
    return {
      error: `"${a}" is not an area (expected one of: ${AREAS.join(', ')})`,
    }
  const c = color || '#6366f1'
  if (!HEX_RE.test(c)) return { error: `"${c}" is not a #rrggbb colour` }
  const i = icon || 'folder'
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(i)) return { error: `"${i}" is not a Lucide icon name (kebab-case)` }
  return { area: a, icon: i, color: c }
}

function toPascalCase(id) {
  return id
    .split('-')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('')
}

function toCamelCase(id) {
  const p = toPascalCase(id)
  return p[0].toLowerCase() + p.slice(1)
}

// Naive English pluralizer for table/column names derived from the project
// id. Only appends "s" when the word doesn't already look plural — without
// this, an id whose last word is already plural (e.g. "book-ideas",
// "boardgame-ideas") gets double-pluralized ("bookIdeass", "book_ideass").
function pluralize(word) {
  return /s$/i.test(word) ? word : `${word}s`
}

function utcTimestamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`
  )
}

// --- templates ----------------------------------------------------------------

// The page is deliberately minimal (header, add field, list, empty state): the
// project grows its own from here.
function pageTemplate({ id, Name, emoji, thingsCamel, synced }) {
  const syncFile = `${toCamelCase(id)}Sync`
  const table = `db.table<${Name}Item, string>('${thingsCamel}')`
  const imports = synced
    ? `import { db } from '../../lib/db'
import { add${Name}, MAX_TEXT_LENGTH, sync, type ${Name}Item } from '../../lib/${syncFile}'
`
    : `import { db } from '../../lib/db'
`
  const local = synced
    ? `// Local-first: reads Dexie, writes through ../../lib/${syncFile}.ts, so it works
// offline and signed out.
`
    : `// Local-only: works fully offline against Dexie, no sync.
//
// The row shape is a placeholder: move it into src/lib/db.ts as a typed table
// (docs/NEW_PROJECT.md step 3), then use \`db.${thingsCamel}\` below.
interface ${Name}Item {
  id: string
  text: string
  createdAt: number
  updatedAt: number
}

// Length cap of the text input.
const MAX_TEXT_LENGTH = 300

async function add${Name}(text: string): Promise<void> {
  const now = Date.now()
  await ${table}.put({ id: crypto.randomUUID(), text, createdAt: now, updatedAt: now })
}
`
  return `import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/Button'
import { INPUT } from '../../components/field'
import { ListEmptyState } from '../../components/ListEmptyState'
import { PageHeader } from '../../components/PageHeader'
import { runSafe } from '../../lib/runSafe'
${imports}
// Generated by scripts/new-project.mjs.
${local}
export function ${Name}() {
  const items = useLiveQuery(() => ${table}.orderBy('createdAt').reverse().toArray())
  const [text, setText] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    setText('')
    void runSafe(add${Name}, 'Salvataggio non riuscito')(value)
  }

  return (
    <div>
      <PageHeader emoji="${emoji}" title="${Name}"${synced ? ' sync={sync}' : ''} />
      <form onSubmit={submit} className="mb-4 flex gap-2">
        <input
          aria-label="Add something"
          placeholder="Add something…"
          maxLength={MAX_TEXT_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={INPUT}
        />
        <Button type="submit">Add</Button>
      </form>
      {items?.length === 0 && <ListEmptyState emoji="${emoji}" title="Nothing yet" hint="Items you add work offline." />}
      <ul className="flex flex-col gap-2">
        {items?.map((item) => (
          <li key={item.id} className="rounded-lg bg-slate-100 px-3.5 py-2.5 dark:bg-slate-800">
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  )
}
`
}

function syncTemplate({ id, Name, thingsCamel, remoteTable }) {
  return `import { db, type OutboxPayload, type OutboxTable } from './db'
import { createCloudSync, type TableSync } from './cloudSync'

// Generated by scripts/new-project.mjs from the model in docs/NEW_PROJECT.md
// (a made-up project, not a real one). Local-first sync for
// the ${id} project, built on the generic engine in cloudSync.ts.
//
// NOTE: until you complete docs/NEW_PROJECT.md step 3 (move ${Name}Item into
// src/lib/db.ts as a real typed table, and add the line
// \`${remoteTable}: ${Name}\` to the OutboxMap interface there), this file
// can't be *statically* known by the compiler to be one of the sync engine's
// known tables/payloads. The two \`as unknown as\` casts below are scaffolding
// for that gap — delete them once the db.ts edits land, at which point
// '${remoteTable}' and ${Name} will satisfy OutboxMap for real and
// \`db.table('${thingsCamel}')\` can become \`db.${thingsCamel}\`.

// Cap — MUST match the \`check (char_length(text) <= 300)\` in the SQL
// migration; the page passes it to the input as maxLength.
export const MAX_TEXT_LENGTH = 300

export interface ${Name}Item {
  id: string
  text: string
  createdAt: number
  updatedAt: number
}

interface ${Name}Row {
  id: string
  text: string
  created_at: number
  updated_at: number
}

const REMOTE = '${remoteTable}' as unknown as OutboxTable

const ${thingsCamel}Table: TableSync<${Name}Item, ${Name}Row> = {
  remote: REMOTE,
  table: () => db.table<${Name}Item, string>('${thingsCamel}'),
  columns: 'id, text, created_at, updated_at',
  realtime: true,
  updatedAt: (t) => t.updatedAt,
  toRow: (t) => ({
    id: t.id,
    text: t.text,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    text: r.text,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: '${id}',
  tables: [${thingsCamel}Table],
})

// --- Local mutations (used by the UI; safe with or without sync) -----------

export async function add${Name}(text: string): Promise<void> {
  const now = Date.now()
  const item: ${Name}Item = {
    id: crypto.randomUUID(),
    text: text.trim().slice(0, MAX_TEXT_LENGTH),
    createdAt: now,
    updatedAt: now,
  }
  await engine.upsert(REMOTE, item as unknown as OutboxPayload)
}

export async function delete${Name}(id: string): Promise<void> {
  await engine.remove(REMOTE, id)
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI,
 *  and add it to src/lib/engines.ts (that starts and watches it). */
export const sync = engine
`
}

// Private (the owner only) unless --shared: then guests can be invited.
export function sqlTemplate({ id, remoteTable, shared = false }) {
  const access = shared
    ? `-- One policy for all ops. WITH CHECK on the write side is required so a guest
-- can't insert/update rows for a project she isn't a member of.
create policy "members full access" on public.${remoteTable}
  for all
  using (public.is_member('${id}'))
  with check (public.is_member('${id}'));`
    : `-- OWNER ONLY: never is_member(), no shareable_projects row. This migration must
-- also replace delete_my_cloud_copy (copy its latest definition, add
-- "when '${id}' then array['${remoteTable}']"): docs/NEW_PROJECT.md step 5.
create policy "owner full access" on public.${remoteTable}
  for all
  using (public.is_owner())
  with check (public.is_owner());`
  const invite = shared
    ? `
-- Let /sharing hand out a per-project invite link (#/join/p/<token>).
insert into public.shareable_projects (id) values ('${id}') on conflict do nothing;
`
    : ''
  return `-- ${id}: generated by scripts/new-project.mjs. Columns mirror the Dexie shape
-- in src/lib/db.ts (once you've moved the placeholder type there per
-- docs/NEW_PROJECT.md step 3); timestamps are epoch milliseconds (bigint) to
-- match the client.
-- Length caps: text 300. MUST match MAX_TEXT_LENGTH in src/lib/${toCamelCase(id)}Sync.ts
-- (the input's maxLength); change both together.

create table public.${remoteTable} (
  id uuid primary key,
  text text not null check (char_length(text) <= 300),
  created_at bigint not null,
  updated_at bigint not null
);

alter table public.${remoteTable} enable row level security;

${access}

-- Server-side last-writer-wins: an update carrying an OLDER updated_at than
-- the stored row is silently ignored (a phone flushing a days-old outbox
-- can't clobber newer edits). Keep it while the table has updated_at.
create trigger ignore_stale_update before update on public.${remoteTable}
  for each row execute function public.ignore_stale_update();

-- Realtime, so edits reach other devices live.
alter publication supabase_realtime add table public.${remoteTable};
${invite}`
}

// --- manual-step TODO printer -------------------------------------------------

function detectNextDbVersion(dbTsSource) {
  const matches = [...dbTsSource.matchAll(/db\.version\((\d+)\)/g)].map((m) => Number(m[1]))
  const highest = matches.length > 0 ? Math.max(...matches) : 0
  return highest + 1
}

function printTodos({ id, Name, emoji, area, icon, color, synced, shared, thingsCamel, remoteTable, nextVersion }) {
  console.log(`
Generated the files that are safe to generate. 3 manual edits left — existing files are never rewritten automatically (too fragile), so paste these in yourself:

1. Registry entry — src/lib/projects.ts (add to the \`projects\` array; icon must exist in src/components/projectIcons.ts, copy its SVG elements from lucide.dev if not):

  {
    id: '${id}',
    name: '${Name}',
    emoji: '${emoji}',
    area: '${area}',
    icon: '${icon}',
    color: '${color}',
    description: 'One line shown on the home card.',
    path: '/${id}',
    status: 'live',${shared ? '' : '\n    ownerOnly: true,'}
  },

2. Route — src/App.tsx:

  const ${Name} = page(() => import('./projects/${id}/${Name}'), '${Name}')

  // …inside <Routes> / <Route element={<Layout />}> …
  <Route path="/${id}" element={<${Name} />} />
${
  synced
    ? `
   Engine — src/lib/engines.ts (ONE line: starts it, watches its health, gives
   it the sync switch):

  import { sync as ${toCamelCase(id)} } from './${toCamelCase(id)}Sync'
  // …in the \`engines\` array …
  { label: '${Name}', path: '/${id}', sync: ${toCamelCase(id)}${shared ? '' : ", privateScope: 'owner'"} },
${
  shared
    ? ''
    : `
   Owner-only sync (engines.test.ts fails until both are done):
     - add '${id}' to OWNER_ONLY_SYNCED in src/lib/syncSwitch.ts;
     - in the generated migration, replace delete_my_cloud_copy (copy its
       latest definition, add: when '${id}' then array['${remoteTable}']).
`
}`
    : ''
}
3. Dexie table — src/lib/db.ts (three edits):

   a. Row interface (replace the placeholder ${Name}Item type in ${
     synced ? `src/lib/${toCamelCase(id)}Sync.ts` : `src/projects/${id}/${Name}.tsx`
   } with this, then import it from db.ts instead):

  export interface ${Name} {
    id: string
    text: string
    createdAt: number
    updatedAt: number   // bump on every write — enables last-writer-wins
  }
${
  synced
    ? `
   b. Add ONE line to the OutboxMap interface (remote table name -> row type;
      OutboxTable and OutboxPayload are derived from it, don't touch them):

  export interface OutboxMap {
    // …existing…
    ${remoteTable}: ${Name}
  }
`
    : ''
}
   c. Table declaration + a new db.version(${nextVersion}) that lists ONLY the new
      table (Dexie carries every other table over; never edit an existing
      db.version(...) block), and the same line in CURRENT_STORES in
      src/lib/db.upgrade.test.ts:

  export const db = new Dexie('dashboard') as Dexie & {
    // …existing…
    ${thingsCamel}: EntityTable<${Name}, 'id'>
  }

  db.version(${nextVersion}).stores({
    ${thingsCamel}: 'id, createdAt',
  })

   Once done, in ${synced ? `src/lib/${toCamelCase(id)}Sync.ts` : `src/projects/${id}/${Name}.tsx`}: drop the
   \`${Name}Item\` placeholder interface for the real \`${Name}\` import from
   './db'${synced ? ", remove the `as unknown as` casts, and swap `db.table('" + thingsCamel + "')` for `db." + thingsCamel + '` there and in the page' : ", and swap `db.table('" + thingsCamel + "')` for `db." + thingsCamel + '`'}.

Then: run \`npm run build\`.${synced ? '\nOwner runs `npx supabase db push` to apply the migration (workers never do this).' : ''}
`)
}

// --- main ---------------------------------------------------------------------

function main() {
  const { id, synced, shared, name, emoji: emojiArg, area, icon, color } = parseArgs(process.argv.slice(2))

  if (!id) {
    usage()
    process.exit(1)
  }

  if (!KEBAB_RE.test(id)) {
    console.error(`error: "${id}" is not kebab-case (expected e.g. "reading", "meal-planner")`)
    process.exit(1)
  }

  const look = resolveLook({ area, icon, color })
  if (look.error) {
    console.error(`error: ${look.error}`)
    process.exit(1)
  }

  const projectDir = join(ROOT, 'src', 'projects', id)
  if (existsSync(projectDir)) {
    console.error(`error: src/projects/${id} already exists`)
    process.exit(1)
  }

  const Name = name || toPascalCase(id)
  const emoji = emojiArg || '📦'
  const thingsCamel = pluralize(toCamelCase(id))
  const remoteTable = pluralize(id.replace(/-/g, '_'))

  mkdirSync(projectDir, { recursive: true })
  const pagePath = join(projectDir, `${Name}.tsx`)
  writeFileSync(pagePath, pageTemplate({ id, Name, emoji, thingsCamel, synced }))
  console.log(`created ${pagePath.replace(ROOT + '/', '')}`)

  let syncPath = null
  let sqlPath = null
  if (synced) {
    syncPath = join(ROOT, 'src', 'lib', `${toCamelCase(id)}Sync.ts`)
    if (existsSync(syncPath)) {
      console.error(`error: src/lib/${toCamelCase(id)}Sync.ts already exists`)
      process.exit(1)
    }
    writeFileSync(syncPath, syncTemplate({ id, Name, thingsCamel, remoteTable }))
    console.log(`created ${syncPath.replace(ROOT + '/', '')}`)

    const migrationsDir = join(ROOT, 'supabase', 'migrations')
    mkdirSync(migrationsDir, { recursive: true })
    sqlPath = join(migrationsDir, `${utcTimestamp()}_${id}.sql`)
    writeFileSync(sqlPath, sqlTemplate({ id, remoteTable, shared }))
    console.log(`created ${sqlPath.replace(ROOT + '/', '')}`)
  }

  const dbTsPath = join(ROOT, 'src', 'lib', 'db.ts')
  const nextVersion = detectNextDbVersion(readFileSync(dbTsPath, 'utf8'))

  printTodos({
    id,
    Name,
    emoji,
    area: look.area,
    icon: look.icon,
    color: look.color,
    synced,
    shared,
    thingsCamel,
    remoteTable,
    nextVersion,
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()

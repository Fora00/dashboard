// Every npm script, grouped by use, with one line each (CMD1). `npm run help`
// prints it; commands.test.ts checks it matches package.json both ways, so a
// new script without a line here fails `npm run check`.
//
// Naming (owner, 2026-12-14: simple names to remember): everything that moves
// data between the Mac, the dashboard and Things starts with `sync:`.
// `sync` / `sync:<step>` gather on the Mac and queue for the import page;
// `sync:<kind>:link` only validate one file and print (or --queue) its import
// link; `sync:open` opens the page; `sync:close`, `sync:budgets` and
// `sync:week:*` go the other way (dashboard → Things / ~/life).
// The old names (life:*-link, sites:link, …) were removed in KS4 (2026-12-16).

export const GROUPS = ['Da ricordare', 'Ogni tanto', 'Li usa Claude', 'Sviluppo', 'Manutenzione'] as const
/** The groups `npm run help` shows without --tutti: the owner's own commands. */
export const OWNER_GROUPS: readonly Group[] = ['Da ricordare', 'Ogni tanto']
export type Group = (typeof GROUPS)[number]

export interface Command {
  name: string
  group: Group
  /** One line, Italian, what it does (no personal data). */
  desc: string
}

export const COMMANDS: Command[] = [
  { name: 'help', group: 'Da ricordare', desc: 'questa lista' },
  {
    name: 'sync',
    group: 'Da ricordare',
    desc: 'tutto (soldi, abitudini, Things → Oggi, spesa, siti, engine), poi una pagina di import; -- --no-open: solo coda',
  },
  {
    name: 'sync:open',
    group: 'Da ricordare',
    desc: 'apre la pagina di import con quello che è in coda (-- --again: riapre l’ultimo invio)',
  },
  {
    name: 'sync:close',
    group: 'Da ricordare',
    desc: 'le righe Oggi spuntate sulla dashboard chiudono i to-do in Things',
  },

  { name: 'sync:pull', group: 'Ogni tanto', desc: 'pull.sh: Readwise, Reader, Calendario, Notion in ~/life' },
  {
    name: 'sync:soldi',
    group: 'Da ricordare',
    desc: 'GreenBooks → Soldi, Patrimonio, Transazioni (solo se cambiati)',
  },
  {
    name: 'sync:tricount',
    group: 'Ogni tanto',
    desc: 'gruppi Tricount → CSV da importare in GreenBooks (solo le differenze; -- --dry-run: solo guarda)',
  },
  { name: 'sync:engines', group: 'Ogni tanto', desc: 'storico engine per settimana' },
  { name: 'sync:sites', group: 'Ogni tanto', desc: 'repo con GitHub Pages → Siti' },
  { name: 'sync:things', group: 'Ogni tanto', desc: 'to-do 🚨 / 🎯 / 🐌 di Things → righe di Oggi' },
  {
    name: 'sync:ticks',
    group: 'Ogni tanto',
    desc: 'to-do chiusi in Things → spunte nelle righe di Oggi e nelle ⭐ della settimana',
  },
  { name: 'sync:spesa', group: 'Ogni tanto', desc: 'Dispensa ↔ progetto Spesa di Things, nei due sensi' },
  { name: 'sync:screen', group: 'Ogni tanto', desc: 'tempo schermo misurato (giorni cambiati)' },
  { name: 'sync:auto', group: 'Ogni tanto', desc: 'sessioni Notion e persone scritte in chat (giorni cambiati)' },
  { name: 'sync:habits', group: 'Da ricordare', desc: 'sync:screen + sync:auto: i dati delle abitudini automatiche' },
  { name: 'sync:check', group: 'Ogni tanto', desc: 'salute di Things in una riga (solo lettura)' },

  {
    name: 'sync:oggi:link',
    group: 'Li usa Claude',
    desc: '<giorno> "riga" …: le righe di Oggi (usato da /oggi)',
  },
  {
    name: 'sync:week:link',
    group: 'Li usa Claude',
    desc: '<week.json>: la settimana di Life (usato da /settimana)',
  },
  {
    name: 'sync:habits-plan:link',
    group: 'Li usa Claude',
    desc: 'piano abitudini (nuove e modifiche)',
  },
  {
    name: 'sync:habit-history:link',
    group: 'Li usa Claude',
    desc: '<file>: storico abitudini ricostruito',
  },
  { name: 'sync:engines:link', group: 'Li usa Claude', desc: 'storico engine (engines-history.json)' },
  { name: 'sync:soldi:link', group: 'Li usa Claude', desc: 'totali mensili (monthly-totals.csv)' },
  {
    name: 'sync:patrimonio:link',
    group: 'Li usa Claude',
    desc: 'saldi di fine mese (account-balances.csv)',
  },
  {
    name: 'sync:transazioni:link',
    group: 'Li usa Claude',
    desc: 'singole transazioni (transactions.csv)',
  },
  { name: 'sync:screen:link', group: 'Li usa Claude', desc: 'tempo schermo per giorno' },
  { name: 'sync:auto:link', group: 'Li usa Claude', desc: 'sessioni e persone raggiunte per giorno' },
  { name: 'sync:ticks:link', group: 'Li usa Claude', desc: 'righe di Oggi e ⭐ chiuse in Things' },
  { name: 'sync:sites:link', group: 'Li usa Claude', desc: 'repo con GitHub Pages' },
  {
    name: 'sync:events-seed:link',
    group: 'Li usa Claude',
    desc: '<seed.json>: seme degli interessi eventi',
  },

  { name: 'sync:budgets', group: 'Ogni tanto', desc: 'budget copiati da /soldi → ~/life/money/data' },
  {
    name: 'sync:week:things',
    group: 'Li usa Claude',
    desc: '<week.json>: aree/progetti → id di Things (usato da /settimana)',
  },
  {
    name: 'sync:week:status',
    group: 'Li usa Claude',
    desc: 'export di Life su stdin: cosa è successo in Things ai task inviati',
  },

  { name: 'dev', group: 'Sviluppo', desc: 'Vite in locale' },
  { name: 'dev:auth', group: 'Sviluppo', desc: 'Vite con il login di sviluppo' },
  { name: 'build', group: 'Sviluppo', desc: 'tsc + build di produzione' },
  { name: 'preview', group: 'Sviluppo', desc: 'serve la build' },
  { name: 'check', group: 'Sviluppo', desc: 'lint + formato + tipi + test (anche pre-commit)' },
  { name: 'lint', group: 'Sviluppo', desc: 'oxlint' },
  { name: 'format', group: 'Sviluppo', desc: 'oxfmt (scrive)' },
  { name: 'format:check', group: 'Sviluppo', desc: 'oxfmt (controlla)' },
  { name: 'test', group: 'Sviluppo', desc: 'vitest' },
  { name: 'e2e', group: 'Sviluppo', desc: 'Playwright' },
  { name: 'prepare', group: 'Sviluppo', desc: 'attiva gli hook di .githooks (lo lancia npm)' },
  { name: 'new-project', group: 'Sviluppo', desc: '<id>: scheletro di un nuovo progetto' },
  { name: 'roadmap', group: 'Sviluppo', desc: 'task aperti di ROADMAP.md con numero di riga' },

  { name: 'db:types', group: 'Manutenzione', desc: 'rigenera i tipi del database (solo orchestratore)' },
  {
    name: 'backup:restore',
    group: 'Manutenzione',
    desc: 'da una copia del cloud a un file per «Importa backup» (docs/OFFLINE.md); -- AAAA-MM-GG per un altro giorno',
  },
  { name: 'backup:cloud', group: 'Manutenzione', desc: 'copia JSON delle tabelle cloud (settimanale, launchd)' },
  { name: 'events:crawl', group: 'Manutenzione', desc: 'crawler degli eventi' },
  {
    name: 'courses:vault-check',
    group: 'Manutenzione',
    desc: 'controlla che le note del vault citate nei corsi esistano (solo sul Mac)',
  },
  { name: 'learning:bias', group: 'Manutenzione', desc: 'controlla la posizione delle risposte nei quiz' },
]

/** Old name → new name. Each old name runs exactly the new one's command. */
/** The help text: the owner's groups, or with `all` every group. */
export function helpText(all = false): string {
  const shown = all ? COMMANDS : COMMANDS.filter((c) => OWNER_GROUPS.includes(c.group))
  const width = Math.max(...shown.map((c) => c.name.length))
  const out: string[] = ['npm run <comando> (argomenti dopo --)']
  for (const g of GROUPS) {
    const cmds = shown.filter((x) => x.group === g)
    if (cmds.length === 0) continue
    out.push('', g)
    for (const c of cmds) out.push(`  ${c.name.padEnd(width)}  ${c.desc}`)
  }
  if (!all) out.push('', 'Quelli di Claude e di sviluppo: npm run help -- --tutti')
  return out.join('\n')
}

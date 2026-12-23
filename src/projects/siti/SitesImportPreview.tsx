import type { Site } from '../../lib/db'
import type { SitesImportPlan } from './sitesMerge'
import { siteName } from './sitesView'

// The preview of a Siti import link (summary + new / updated / gone repos),
// shared by /siti/import (SitiImport.tsx) and the import hub (/import).
// Renders only: planning and writing stay with the page.

export function SitesImportPreview({ plan }: { plan: SitesImportPlan }) {
  return (
    <>
      <p className="text-sm font-medium" data-testid="sites-import-summary">
        {plan.added.length} nuovi, {plan.updated.length} aggiornati, {plan.gone.length} spariti da GitHub,{' '}
        {plan.unchanged} invariati
      </p>
      <Group title="Nuovi" tone="text-sky-700 dark:text-sky-400" sites={plan.added} testId="sites-import-added" />
      <Group
        title="Aggiornati"
        tone="text-amber-700 dark:text-amber-400"
        sites={plan.updated}
        testId="sites-import-updated"
      />
      <Group
        title="Spariti da GitHub"
        tone="text-rose-700 dark:text-rose-400"
        sites={plan.gone}
        testId="sites-import-gone"
      />
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Da GitHub arrivano solo indirizzo, descrizione e ultimo deploy: nome, note, stato e fissati restano i tuoi. Un
        repo sparito resta nella lista, segnato.
      </p>
    </>
  )
}

function Group({ title, tone, sites, testId }: { title: string; tone: string; sites: Site[]; testId: string }) {
  if (sites.length === 0) return null
  return (
    <div>
      <h3 className={`mb-1 text-xs font-semibold ${tone}`}>
        {title} ({sites.length})
      </h3>
      <ul
        className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700"
        data-testid={testId}
      >
        {sites.map((s) => (
          <li key={s.id} className="flex min-h-10 flex-wrap items-center gap-x-3 px-3 py-1.5 text-sm">
            <span className="font-medium">{siteName(s)}</span>
            <span className="min-w-0 truncate text-xs text-slate-500 dark:text-slate-400">{s.repo}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

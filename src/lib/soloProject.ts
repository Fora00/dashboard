import type { AppManifestBase } from './projectManifest'
import type { ProjectMeta } from './projects'

// Solo app (SH2): one project alone at its own address, /dashboard/app/only/<id>/, to send to other people.
// It shows that project and nothing else: no menu, no search, no sign-in, no sync. Pure (no React, no DOM):
// vite.config.ts imports it. The page itself is src/solo/.

/** Projects with a solo app. Each needs app/only/<id>/index.html, its routes in src/solo/routes.tsx and its solo icons. */
export const SOLO_IDS = ['esercizi', 'spirit-island', 'zine', 'events', 'cucina', 'giochi', 'viaggi'] as const
export type SoloId = (typeof SOLO_IDS)[number]

/** Where the solo app is only a part of the project: what it has, in place of the project's description. */
export const SOLO_PART: Partial<Record<SoloId, string>> = { cucina: 'Alimenti di stagione e tecniche.' }

export const isSolo = (id: string): id is SoloId => (SOLO_IDS as readonly string[]).includes(id)

export const soloPath = (id: SoloId) => `app/only/${id}/`

/** Several projects in one link: app/only/?p=<id>,<id>. The address says which; it is a list, not a protection. */
export const SOLO_LIST_PATH = 'app/only/'

/** The projects of a list address (`?p=`): known ones only, each once. */
export function soloIdsFrom(search: string): SoloId[] {
  return [...new Set((new URLSearchParams(search).get('p') ?? '').split(','))].filter(isSolo)
}

/** The scope is the solo folder, so the installed app cannot wander into the dashboard. */
export function soloManifest(
  p: Pick<ProjectMeta, 'name' | 'description'> & { id: SoloId },
  base: string,
  shared: AppManifestBase,
) {
  const url = `${base}${soloPath(p.id)}`
  const icon = (file: string) => `${base}icons/solo/${p.id}-${file}.png`
  return {
    id: url,
    name: p.name,
    short_name: p.name,
    description: SOLO_PART[p.id] ?? p.description,
    lang: 'it',
    start_url: url,
    scope: url,
    ...shared,
    icons: [
      { src: icon('192'), sizes: '192x192', type: 'image/png' },
      { src: icon('512'), sizes: '512x512', type: 'image/png' },
      { src: icon('maskable-512'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

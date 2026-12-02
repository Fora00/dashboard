import type { ProjectMeta } from './projects'

// IC4 EXPERIMENT: one web app manifest per project, so "Add to Home Screen" /
// "Install" on a project page makes an app that opens that project. Pure (no
// React, no DOM): vite.config.ts imports it to emit the files at build time,
// homeScreenMeta.ts to point <link rel="manifest"> at the right one.

/** Fields every per-project manifest shares with the main app manifest (vite.config.ts). */
export interface AppManifestBase {
  theme_color: string
  background_color: string
  display: 'standalone'
}

/** Served path of a project's manifest. `base` is the Vite base ('/dashboard/'). */
export function projectManifestHref(id: string, base: string): string {
  return `${base}manifests/${id}.webmanifest`
}

/**
 * The manifest for one project. URLs are absolute paths (the file lives in
 * manifests/, so relative ones would resolve against that folder).
 * - start_url carries the HashRouter route, so launching opens the project
 *   (and the last-route restore leaves a url with a route alone).
 * - scope is the whole app, like the main manifest: links between projects stay in the app.
 * - id is a path never navigated to: unique per project, so Chrome/Android
 *   install it as its own app instead of updating the main one (an id drops
 *   the fragment, so `#/<id>` would collide with the main app's id).
 */
export function projectManifest(
  p: Pick<ProjectMeta, 'id' | 'name' | 'description' | 'path'>,
  base: string,
  shared: AppManifestBase,
) {
  return {
    id: `${base}app/${p.id}`,
    name: p.name,
    short_name: p.name,
    description: p.description,
    start_url: `${base}#${p.path}`,
    scope: base,
    ...shared,
    icons: [{ src: `${base}icons/projects/${p.id}.png`, sizes: '180x180', type: 'image/png' }],
  }
}

import { soloIdsFrom } from './soloProject'

const solo = typeof document === 'undefined' ? undefined : document.getElementById('root')?.dataset.solo

/** True inside a solo app (app/only/<id>/index.html, lib/soloProject.ts): one project alone, no sync, no sign-in. */
export const SOLO_PAGE = solo !== undefined

/** True on app/only/?p=..., several projects in one link: no manifest, so nothing there offers to install. */
export const SOLO_LIST = solo === ''

const here = SOLO_LIST ? soloIdsFrom(location.search) : [solo]

/** Whether `id` can be opened from here: always in the dashboard, in a solo app only what the link holds. */
export const reachable = (id: string) => !SOLO_PAGE || (here as readonly (string | undefined)[]).includes(id)

/** Where a project's first page goes back to: the list, when the link holds more than one project. */
export const SOLO_BACK = SOLO_LIST && here.length > 1 ? { to: '/', label: 'Progetti' } : null

/** True inside a solo app (app/only/<id>/index.html, lib/soloProject.ts): one project alone, no sync, no sign-in. */
export const SOLO_PAGE = typeof document !== 'undefined' && document.getElementById('root')?.dataset.solo !== undefined

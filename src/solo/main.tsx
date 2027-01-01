import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { persistWhenInstalled } from '../lib/db'
import { SOLO_LIST } from '../lib/soloPage'
import { isSolo, soloIdsFrom } from '../lib/soloProject'
import { SoloApp } from './SoloApp'

// Entry of app/only/<id>/index.html (one project) and app/only/index.html (the ones in ?p=). Not main.tsx: no sync, no sign-in, no last-page memory of the dashboard.
const root = document.getElementById('root')!
const ids = SOLO_LIST ? soloIdsFrom(location.search) : [root.dataset.solo ?? ''].filter(isSolo)
if (!SOLO_LIST && ids.length === 0) throw new Error(`Unknown solo app: ${root.dataset.solo}`)

void persistWhenInstalled()

createRoot(root).render(
  <StrictMode>
    <SoloApp ids={ids} />
  </StrictMode>,
)

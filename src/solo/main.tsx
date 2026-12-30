import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { SOLO_IDS } from '../lib/soloProject'
import { SoloApp } from './SoloApp'

// Entry of app/only/<id>/index.html. Not main.tsx: no sync, no sign-in, no last-page memory of the dashboard.
const root = document.getElementById('root')!
const id = SOLO_IDS.find((x) => x === root.dataset.solo)
if (!id) throw new Error(`Unknown solo app: ${root.dataset.solo}`)

createRoot(root).render(
  <StrictMode>
    <SoloApp id={id} />
  </StrictMode>,
)

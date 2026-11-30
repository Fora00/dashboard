import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { installSyncSwitch } from './lib/syncSwitch'

// The per-project sync switch (SY1) must be registered before App starts any
// sync engine (they start in App's effect once signed in).
installSyncSwitch()

if (import.meta.env.DEV) {
  // Dev only: demo data on first run; `await resetDemoData()` in the console refills it.
  void import('./lib/devDemo').then((m) => {
    Object.assign(window, { resetDemoData: m.resetDemoData })
    return m.seedDemoDataOnce()
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

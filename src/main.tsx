import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadFullFoods } from './data/foods'

// table CIQUAL complète, chargée en arrière-plan
loadFullFoods()

// Service worker (hors-ligne + installation) — uniquement quand l'app est servie depuis son propre site
if ('serviceWorker' in navigator && import.meta.env.PROD && window.top === window.self && !window.claude) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {})
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

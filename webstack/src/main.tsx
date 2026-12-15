import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/styles/tokens.css'
import '@/styles/palettes.css'
import '@/styles/base.css'
import '@/styles/layout.css'
import '@/styles/board.css'
import '@/styles/disc.css'
import '@/styles/controls.css'
import '@/styles/select.css'
import '@/styles/dialog.css'
import '@/styles/result.css'
import '@/styles/customize.css'
import '@/styles/log.css'
import '@/styles/leaderboard.css'
import '@/styles/responsive.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

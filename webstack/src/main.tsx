import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/styles/tokens.css'
import '@/styles/tokens-light.css'
import '@/styles/base.css'
import '@/styles/layout.css'
import '@/styles/board.css'
import '@/styles/controls.css'
import '@/styles/select.css'
import '@/styles/panel.css'
import '@/styles/modal.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import '@fontsource-variable/figtree'
import '@fontsource-variable/gabarito'
import './styles/app.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { startCloud } from './lib/cloud'

// After a new release, an open tab can ask for a file that no longer exists. Load the new version once.
addEventListener('vite:preloadError', e => { try { if (Date.now() - Number(sessionStorage.getItem('mb_reload')) < 60_000) return; sessionStorage.setItem('mb_reload', String(Date.now())) } catch { return } e.preventDefault(); location.reload() })

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>)
void startCloud()

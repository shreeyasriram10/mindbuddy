import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { Broken } from './components/Broken'
import { HelpDialog, Loader, say, SignOutDialog, Toaster } from './components/ui'
import { Shell } from './components/Shell'
import { useMotionOn } from './lib/motion'
import { useSaveFailed } from './lib/store'

const Landing = lazy(() => import('./pages/Landing')); const Today = lazy(() => import('./pages/Today')); const Breathe = lazy(() => import('./pages/Breathe'))
const Meditate = lazy(() => import('./pages/Meditate')); const Journal = lazy(() => import('./pages/Journal')); const Talk = lazy(() => import('./pages/Talk'))
const Insights = lazy(() => import('./pages/Insights')); const Learn = lazy(() => import('./pages/Learn')); const Article = lazy(() => import('./pages/Article'))
const Settings = lazy(() => import('./pages/Settings')); const SignIn = lazy(() => import('./pages/SignIn')); const Sources = lazy(() => import('./pages/Sources')); const Legal = lazy(() => import('./pages/Legal'))

/** Links to sections of the v1 page keep working. */
const OLD: Record<string, string> = { '#mood': '/app', '#dashboard': '/app', '#analytics': '/app/insights', '#selfcare': '/app/learn', '#resources': '/app/learn' }

export function App() {
  const { pathname, hash } = useLocation(); const motionOn = useMotionOn(); const failed = useSaveFailed()
  useEffect(() => { document.documentElement.dataset.motion = motionOn ? 'on' : 'off' }, [motionOn])
  useEffect(() => { if (!hash) window.scrollTo(0, 0) }, [pathname, hash])
  useEffect(() => { if (failed) say("Your browser wouldn't save that. It might be full, or in private mode.") }, [failed])
  if (pathname === '/' && OLD[hash]) return <Navigate to={OLD[hash]} replace />
  return (
    <>
      <Broken at={pathname}><Suspense fallback={<Loader full />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<Shell />}>
            <Route index element={<Today />} /><Route path="breathe" element={<Breathe />} /><Route path="meditate" element={<Meditate />} />
            <Route path="journal" element={<Journal />} /><Route path="talk" element={<Talk />} /><Route path="insights" element={<Insights />} />
            <Route path="learn" element={<Learn />} /><Route path="learn/:slug" element={<Article />} /><Route path="settings" element={<Settings />} />
          </Route>
          <Route path="/signin" element={<SignIn isNew={false} />} /><Route path="/signup" element={<SignIn isNew />} /><Route path="/login" element={<Navigate to="/signin" replace />} /><Route path="/sources" element={<Sources />} />
          <Route path="/privacy" element={<Legal page="privacy" />} /><Route path="/terms" element={<Legal page="terms" />} />
          <Route path="*" element={<Legal page="missing" />} />
        </Routes>
      </Suspense></Broken>
      <HelpDialog /><SignOutDialog /><Toaster />
    </>
  )
}

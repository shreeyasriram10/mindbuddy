import { motion } from 'motion/react'
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router'
import { AccountForm } from '../components/AccountForm'
import { NimDrawing } from '../components/Sky'
import { say, showHelp, usePageTitle } from '../components/ui'
import { startCloud, useCloud } from '../lib/cloud'
import { useMotionOn } from '../lib/motion'
import type { Mood } from '../lib/types'

const Globe = lazy(() => import('../components/Globe'))
const wide = matchMedia('(min-width: 961px)')
const useWide = () => useSyncExternalStore(l => { wide.addEventListener('change', l); return () => wide.removeEventListener('change', l) }, () => wide.matches)

/** One page for both, so switching keeps the scene. The sky clears as the form fills in. */
export default function SignIn({ isNew }: { isNew: boolean }) {
  usePageTitle(isNew ? 'Sign up' : 'Sign in')
  const { features, email, checked } = useCloud(); const go = useNavigate(); const big = useWide(); const on = useMotionOn()
  const [progress, setProgress] = useState(0); const [shy, setShy] = useState(false); const [trying, setTrying] = useState(false)
  const mood: Mood = progress >= 1 ? 'happy' : progress > 0 ? 'good' : 'neutral'
  useEffect(() => { if (email) go('/app', { replace: true }) }, [email, go])
  useEffect(() => { setProgress(0); setShy(false) }, [isNew])
  return (
    <div className="sign" data-mood={mood}><a className="skip" href="#main">Skip to the form</a>
      <header className="row between" style={{ flexWrap: 'nowrap' }}><Link className="brand" to="/"><img src="/icon.svg" alt="" />MindBuddy</Link><button className="help-btn" onClick={showHelp}>I need help</button></header>
      <div className="sign-in">
        {big && <section className="sign-scene" aria-label="About accounts"><Suspense fallback={<div className="globe" />}><Globe mood={mood} /></Suspense>
          <div><p className="display">{isNew ? 'Same sky, on every device.' : "Nim kept your spot."}</p><p>{isNew ? 'Check in on your phone, write on your laptop, and find it all in one place.' : 'Your weather, your pages and your little things are right where you left them.'}</p></div></section>}
        <main id="main" className="sign-card">{!big && <NimDrawing className="peek" shy={shy} />}
          <nav className="switch" aria-label="Sign in or sign up"><Link to="/signin" replace aria-current={isNew ? undefined : 'page'}>Sign in</Link><Link to="/signup" replace aria-current={isNew ? 'page' : undefined}>Sign up</Link></nav>
          <motion.div key={String(isNew)} className="stack" style={{ gap: 20 }} initial={on ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <div className="stack" style={{ gap: 8 }}><h1>{isNew ? "Let's make you an account" : 'Hey, welcome back'}</h1>
              {features?.accounts && <p className="quiet">{isNew ? 'Everything already on this device comes with you.' : 'Pop your details in and we\'ll bring your entries over.'}</p>}</div>
            {!checked ? <p role="status" className="row" style={{ minHeight: 200, justifyContent: 'center' }}><i className="spin" aria-hidden="true" />One sec…</p>
              : features?.accounts ? <><AccountForm key={String(isNew)} isNew={isNew} onProgress={setProgress} onSecret={setShy} onDone={() => { say(isNew ? "You're all set. Your entries are synced" : "You're in, and everything's synced"); go('/app', { replace: true }) }} />
                {!isNew && <p className="small quiet">We lock your entries on this device before they're sent, so nobody else can read them. Not even us. <Link to="/privacy">How it works</Link></p>}</>
              : <div className="stack"><p className="notice" role="status">{features ? "Accounts aren't switched on just yet. You don't need one to use MindBuddy, and everything you write is saved on this device." : "We can't reach the server right now. Check your internet and have another go."}</p>
                {!features && <button className="btn" disabled={trying} onClick={() => { setTrying(true); void startCloud().finally(() => setTrying(false)) }}>{trying ? 'Trying…' : 'Try again'}</button>}</div>}
            <Link className="link" style={{ justifySelf: 'center' }} to="/app">Carry on without an account</Link>
          </motion.div>
        </main>
      </div>
    </div>
  )
}

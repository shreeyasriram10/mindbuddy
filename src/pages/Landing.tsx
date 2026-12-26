import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import * as THREE from 'three'
import aurora from '../assets/places/aurora.webp'
import lake from '../assets/places/lake.webp'
import meadow from '../assets/places/meadow.webp'
import rain from '../assets/places/rain.webp'
import { FlatGlobe } from '../components/Globe'
import { SkyIcon } from '../components/Sky'
import { showHelp } from '../components/ui'
import { api, useCloud } from '../lib/cloud'
import { motionOn, useMotionOn } from '../lib/motion'
import { MOOD_MESSAGE } from '../content/words'
import { MOODS, type Mood } from '../lib/types'
import { MOOD_LABEL } from '../three/weather'
import { Stage } from '../three/Stage'
import { BreathingNim } from '../three/Scenes'
import { World } from '../three/World'

gsap.registerPlugin(ScrollTrigger)
const BEATS: { mood: Mood; title: string; text: string }[] = [
  { mood: 'neutral', title: 'Some days are just meh.', text: "Nothing's wrong, nothing's great. You can say that here too." },
  { mood: 'sad', title: 'Some days it pours.', text: "You don't have to cheer up for anyone. Nim's happy to sit in the rain with you." },
  { mood: 'stressed', title: 'Some days everything hits at once.', text: "Three deadlines, twelve unread messages, no lunch. Take one slow breath first." },
  { mood: 'happy', title: 'And then, somehow, it clears.', text: "It's hard to remember that on a bad day. That's why it helps to write the good ones down." },
]
/** Only a picture of what a month can look like. Labelled as an example on the page. */
const SAMPLE = [1, 2, 3, null, 1, 0, 0, 2, 4, 4, 1, 1, null, 0, 1, 3, 3, 2, 1, 0, 1, 2, 1, 4, 1, 0, null, 0]
/** Camera path for the scroll story. The last stretch moves in through the glass, until its sky fills the page. */
function Flight({ progress, children }: { progress: React.RefObject<number>; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null); const { size, viewport } = useThree()
  useFrame(() => {
    if (!g.current) return
    const p = progress.current, wide = size.width > 760, short = !wide && size.height < 720; const into = THREE.MathUtils.smoothstep(p, 0.84, 1)
    const x = wide ? viewport.width * 0.21 : 0, y = wide ? 0 : viewport.height * (short ? 0.265 : 0.2)
    const fit = wide ? Math.min(viewport.height * 0.36, viewport.width * 0.235) : Math.min(viewport.width * 0.42, viewport.height * (short ? 0.17 : 0.24))
    g.current.position.set(x, y * (1 - into * 0.6), 0); g.current.scale.setScalar(fit * (1 + into * (wide ? 1.75 : 2.3))); g.current.rotation.y = Math.sin(p * 5) * 0.12 * (1 - into)
  })
  return <group ref={g}>{children}</group>
}
function PacedNim() {
  const level = useRef(0.4)
  useEffect(() => { let f = 0; const tick = () => { level.current = 0.5 - Math.cos((performance.now() / 10000) * Math.PI * 2) / 2; f = requestAnimationFrame(tick) }; if (motionOn()) tick(); return () => cancelAnimationFrame(f) }, [])
  return <Stage className="fill" camera={{ position: [0, 0, 5.4], fov: 40 }}><BreathingNim level={level} /></Stage>
}
function Contact() {
  const { features } = useCloud(); const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle'); const [error, setError] = useState('')
  if (state === 'sent') return <p className="notice" role="status">Got it! Thanks for writing to me.</p>
  if (!features?.contact) return <div className="stack"><p>This form isn't switched on yet, so come and find me on GitHub for now.</p><a className="btn" style={{ justifySelf: 'start' }} href="https://github.com/shreeyasriram10" target="_blank" rel="noreferrer">Find me on GitHub</a></div>
  return <form onSubmit={async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); setState('busy'); setError(''); try { await api('contact', 'POST', f); setState('sent') } catch (x) { setError((x as Error).message); setState('idle') } }}>
    <label className="field">Name<input className="input" name="name" autoComplete="name" maxLength={120} required /></label><label className="field">Email<input className="input" name="email" type="email" autoComplete="email" maxLength={254} required /></label><label className="field">Message<textarea className="input" name="message" rows={5} maxLength={4000} required /></label>
    {error && <p className="notice bad" role="alert">{error}</p>}<button className="btn" style={{ justifySelf: 'start' }} disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send message'}</button></form>
}

const SignInLink = () => { const { email } = useCloud(); return !email ? <Link className="btn soft sign-link" to="/signin">Sign in</Link> : null }

export default function Landing() {
  const root = useRef<HTMLDivElement>(null); const progress = useRef(0); const [mood, setMood] = useState<Mood>('good'); const [tried, setTried] = useState<Mood | null>(null); const triedNow = useRef<Mood | null>(null); const on = useMotionOn()
  useEffect(() => {
    document.title = 'MindBuddy: so, how are you really?'
    const lenis = on ? new Lenis({ anchors: true }) : null
    const tick = (t: number) => lenis?.raf(t * 1000)
    if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0) }
    const ctx = gsap.context(() => {
      const beats = gsap.utils.toArray<HTMLElement>('.beat')
      ScrollTrigger.create({ trigger: '.beats', start: 'top top', end: 'bottom bottom', onUpdate: s => {
        if (on) progress.current = s.progress
        if (root.current) root.current.dataset.deep = on && s.progress > 0.9 ? 'yes' : 'no'
        const now = beats.filter(b => b.getBoundingClientRect().top < innerHeight * 0.55).at(-1) ?? beats[0]
        setMood(now === beats[0] && triedNow.current ? triedNow.current : now.dataset.sky as Mood)
      } })
      ScrollTrigger.create({ trigger: '.inside', start: 'top 72px', end: 'max', toggleClass: { targets: '.land-nav', className: 'solid' } })
      if (on) gsap.utils.toArray<HTMLElement>('.beat:not(:first-child) > *').forEach(el => gsap.fromTo(el, { opacity: 0, y: 34 }, { opacity: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 62%', scrub: true } }))
    }, root)
    return () => { ctx.revert(); gsap.ticker.remove(tick); lenis?.destroy(); progress.current = 0 }
  }, [on])
  return (
    <div ref={root} className="land" data-mood={mood}>
      <a className="skip" href="#inside">Skip the story</a>
      <header className="land-nav"><Link to="/" className="brand"><img src="/icon.svg" alt="" />MindBuddy</Link><div className="row" style={{ gap: 6 }}><button className="help-btn" onClick={showHelp}>I need help</button><SignInLink /><Link className="btn ink" to="/app">Open</Link></div></header>
      <main>
        <div className="story">
          <Stage className="sky" camera={{ position: [0, 0, 6], fov: 40 }} fallback={<FlatGlobe mood={mood} />}><Flight progress={progress}><World mood={mood} /></Flight></Stage>
          <div className="beats">
            <section className="beat" data-sky="good"><h1 className="display">So, how are you really?</h1><p aria-live="polite">{tried ? MOOD_MESSAGE[tried] : "Not the \"I'm fine\" version. Pick your weather and see what happens to Nim's little world."}</p>
              <div className="moods" role="group" aria-label="How are you feeling?">{MOODS.map(m => <button key={m} className="mood" style={{ '--c': `var(--${m})` } as React.CSSProperties} aria-pressed={tried === m} onClick={() => { triedNow.current = m; setTried(m); setMood(m) }}><SkyIcon mood={m} size={40} />{MOOD_LABEL[m]}</button>)}</div>
              <div className="row"><Link className="btn ink" to="/app">{tried ? 'Save how I feel' : 'Open MindBuddy'}</Link><span className="small">Free, no sign-up</span></div></section>
            {BEATS.map((b, i) => <section key={b.mood} className={`beat ${i === BEATS.length - 1 ? 'last' : ''}`} data-sky={b.mood}><h2>{b.title}</h2><p>{b.text}</p></section>)}
          </div>
        </div>
        <div className="inside" id="inside">
          <section className="feature"><div className="words"><h2 className="big">This is Nim. Breathe along.</h2><p>Nim's the cloud who lives in your globe. When Nim gets bigger, breathe in. When Nim shrinks, breathe out. Try it right now, nobody's watching.</p><Link className="btn" to="/app/breathe">Do a whole minute</Link></div><div className="frame" style={{ background: 'linear-gradient(#b7a5f6, #dccffb 55%, #ffd9c4)', height: 460 }}><PacedNim /></div></section>
          <section className="stack" style={{ gap: 28 }}><div className="row between" style={{ alignItems: 'end' }}><h2 className="big" style={{ maxWidth: '18ch' }}>Need to get out of your room for a bit?</h2><p style={{ maxWidth: '38ch' }}>Go sit by a lake, or listen to some rain. Two minutes is enough, and earphones make it better.</p></div>
            <div className="strip">{[[lake, 'Lake at dawn'], [rain, 'Night rain'], [aurora, 'Northern sky'], [meadow, 'Firefly meadow']].map(([src, name]) => <Link key={name} to="/app/meditate" style={{ backgroundImage: `linear-gradient(transparent 60%, rgb(20 12 50 / .6)), url(${src})` }}>{name}</Link>)}</div></section>
          <section className="feature flip"><div className="words"><h2 className="big">Look back and see how far you've come</h2><p>Check in most days and your weeks turn into little rows of weather. You'll spot things. Maybe Sundays are always grey. Maybe walks really do help.</p><Link className="btn" to="/app">Start my first week</Link></div>
            <figure className="calendar"><figcaption className="small">An example month</figcaption><div>{SAMPLE.map((m, i) => (m === null ? <span key={i} className="blank" /> : <SkyIcon key={i} mood={MOODS[m]} size={42} />))}</div></figure></section>
          <section className="promise"><div className="stack"><h2 className="big">Your diary, not ours</h2><p style={{ fontSize: '1.12rem' }}>You don't need an account. There are no ads, and nobody's tracking what you do here.</p><Link className="link" to="/privacy" style={{ justifySelf: 'start' }}>Read the whole privacy page</Link></div>
            <dl><div><dt>It stays on your device</dt><dd>Everything you write is saved in your own browser, unless you decide to sync it.</dd></div><div><dt>Synced copies are locked</dt><dd>If you do make an account, your entries are locked before they leave your device. We couldn't read them if we tried.</dd></div><div><dt>No made-up numbers</dt><dd>Every chart comes from what you've told it. If you haven't checked in, there's nothing to show.</dd></div><div><dt>It's an app, not a therapist</dt><dd>When you need a real person, there's a button for that on every page.</dd></div></dl></section>
          <section className="contact" id="contact"><div className="stack"><h2 className="big">Hi, I'm Shreeya</h2><p>I'm a computer science student, and I made MindBuddy. If something's broken, or you've got an idea for Nim, tell me. If you need support right now, please tap <button className="link" style={{ display: 'inline', padding: 0, minHeight: 0 }} onClick={showHelp}>I need help</button> instead, because I won't see messages here straight away.</p></div><Contact /></section>
          <footer className="foot-links small"><span className="quiet">MindBuddy © 2026, made by Shreeya S</span><span className="row" style={{ gap: 22 }}><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/sources">Sources</Link><a href="https://github.com/shreeyasriram10/mindbuddy" target="_blank" rel="noreferrer">Source code</a></span></footer>
        </div>
      </main>
    </div>
  )
}

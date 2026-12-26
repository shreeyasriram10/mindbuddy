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
import { showHelp } from '../components/ui'
import { api, useCloud } from '../lib/cloud'
import { motionOn, useMotionOn } from '../lib/motion'
import type { Mood } from '../lib/types'
import { Stage } from '../three/Stage'
import { BreathingNim } from '../three/Scenes'
import { World } from '../three/World'

gsap.registerPlugin(ScrollTrigger)
const BEATS: { mood: Mood; title: string; text: string }[] = [
  { mood: 'neutral', title: 'Some days are just cloud.', text: 'Nothing is wrong and nothing is great. That is worth noting too.' },
  { mood: 'sad', title: 'Some days it rains.', text: 'You do not have to cheer up here. Say it is raining, and Nim will sit in it with you.' },
  { mood: 'stressed', title: 'Some days the wind picks up.', text: 'When everything is moving at once, take one slow breath before the next thing.' },
  { mood: 'happy', title: 'And then it clears.', text: 'Weather passes. Keep a record and you will see how often it does.' },
]
/** Camera path for the scroll story. The last stretch moves in through the glass, until its sky fills the page. */
function Flight({ progress, children }: { progress: React.RefObject<number>; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null); const { size, viewport } = useThree()
  useFrame(() => {
    if (!g.current) return
    const p = progress.current, wide = size.width > 760; const into = THREE.MathUtils.smoothstep(p, 0.84, 1)
    const x = wide ? viewport.width * 0.21 : 0, y = wide ? 0 : viewport.height * 0.2
    const fit = wide ? Math.min(viewport.height * 0.36, viewport.width * 0.235) : Math.min(viewport.width * 0.42, viewport.height * 0.24)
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
  if (state === 'sent') return <p className="notice" role="status">Your message was delivered. Thank you for writing.</p>
  if (!features?.contact) return <div className="stack"><p>The message form is not switched on yet. Until then, the best way to reach Shreeya is on GitHub.</p><a className="btn" style={{ justifySelf: 'start' }} href="https://github.com/shreeyasriram10" target="_blank" rel="noreferrer">Find Shreeya on GitHub</a></div>
  return <form onSubmit={async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); setState('busy'); setError(''); try { await api('contact', 'POST', f); setState('sent') } catch (x) { setError((x as Error).message); setState('idle') } }}>
    <label className="field">Name<input className="input" name="name" autoComplete="name" maxLength={120} required /></label><label className="field">Email<input className="input" name="email" type="email" autoComplete="email" maxLength={254} required /></label><label className="field">Message<textarea className="input" name="message" rows={5} maxLength={4000} required /></label>
    {error && <p className="notice bad" role="alert">{error}</p>}<button className="btn" style={{ justifySelf: 'start' }} disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send message'}</button></form>
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null); const progress = useRef(0); const [mood, setMood] = useState<Mood>('good'); const on = useMotionOn()
  useEffect(() => {
    document.title = 'MindBuddy: check in with your inner weather'
    const lenis = on ? new Lenis({ anchors: true }) : null
    const tick = (t: number) => lenis?.raf(t * 1000)
    if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0) }
    const ctx = gsap.context(() => {
      const beats = gsap.utils.toArray<HTMLElement>('.beat')
      ScrollTrigger.create({ trigger: '.beats', start: 'top top', end: 'bottom bottom', onUpdate: s => {
        if (on) progress.current = s.progress
        if (root.current) root.current.dataset.deep = on && s.progress > 0.9 ? 'yes' : 'no'
        const now = beats.filter(b => b.getBoundingClientRect().top < innerHeight * 0.55).at(-1) ?? beats[0]
        setMood(now.dataset.sky as Mood)
      } })
      ScrollTrigger.create({ trigger: '.inside', start: 'top 72px', end: 'max', toggleClass: { targets: '.land-nav', className: 'solid' } })
      if (on) gsap.utils.toArray<HTMLElement>('.beat:not(:first-child) > *').forEach(el => gsap.fromTo(el, { opacity: 0, y: 34 }, { opacity: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 62%', scrub: true } }))
    }, root)
    return () => { ctx.revert(); gsap.ticker.remove(tick); lenis?.destroy(); progress.current = 0 }
  }, [on])
  return (
    <div ref={root} className="land" data-mood={mood}>
      <a className="skip" href="#inside">Skip the story</a>
      <header className="land-nav"><Link to="/" className="brand"><img src="/icon.svg" alt="" />MindBuddy</Link><div className="row" style={{ gap: 6 }}><button className="help-btn" onClick={showHelp}>Get help</button><Link className="btn ink" to="/app">Open app</Link></div></header>
      <main>
        <div className="story">
          <Stage className="sky" camera={{ position: [0, 0, 6], fov: 40 }} fallback={<FlatGlobe mood={mood} />}><Flight progress={progress}><World mood={mood} /></Flight></Stage>
          <div className="beats">
            <section className="beat" data-sky="good"><h1 className="display">Check in with the weather inside you.</h1><p>MindBuddy is a small, private place to notice how you feel, catch your breath and keep a record of your days.</p><div className="row"><Link className="btn ink" to="/app">Check in now</Link><Link className="btn soft" to="/app/breathe">Breathe for a minute</Link></div></section>
            {BEATS.map((b, i) => <section key={b.mood} className={`beat ${i === BEATS.length - 1 ? 'last' : ''}`} data-sky={b.mood}><h2>{b.title}</h2><p>{b.text}</p></section>)}
          </div>
        </div>
        <div className="inside" id="inside">
          <section className="feature"><div className="words"><h2 className="big">Meet Nim, who breathes slowly so you can too.</h2><p>Nim is the cloud who lives in your globe. Follow along for a minute, or pick from five rhythms, from an easy five in and five out to a longer one for bedtime.</p><Link className="btn" to="/app/breathe">Breathe with Nim</Link></div><div className="frame" style={{ background: 'linear-gradient(#b7a5f6, #dccffb 55%, #ffd9c4)', height: 460 }}><PacedNim /></div></section>
          <section className="stack" style={{ gap: 28 }}><div className="row between" style={{ alignItems: 'end' }}><h2 className="big" style={{ maxWidth: '16ch' }}>Four places to be quiet</h2><p style={{ maxWidth: '38ch' }}>Each is a living 3D scene with sound made in your browser. Sit for two minutes or twenty.</p></div>
            <div className="strip">{[[lake, 'Lake at dawn'], [rain, 'Night rain'], [aurora, 'Northern sky'], [meadow, 'Firefly meadow']].map(([src, name]) => <Link key={name} to="/app/meditate" style={{ backgroundImage: `linear-gradient(transparent 60%, rgb(20 12 50 / .6)), url(${src})` }}>{name}</Link>)}</div></section>
          <section className="promise"><div className="stack"><h2 className="big">What you write stays yours</h2><p style={{ fontSize: '1.12rem' }}>MindBuddy works without an account. There are no adverts and nobody is counting your visits.</p><Link className="link" to="/privacy" style={{ justifySelf: 'start' }}>Read the privacy page</Link></div>
            <dl><div><dt>Saved in your browser</dt><dd>Check-ins, habits and journal entries stay on your device unless you choose to sync.</dd></div><div><dt>Encrypted before it syncs</dt><dd>If you use an account, entries are locked on your device first. The server only holds a sealed copy.</dd></div><div><dt>Patterns you can trust</dt><dd>Every number comes from your own entries, with a table to check it against. No entries, no score.</dd></div><div><dt>Honest about what it is</dt><dd>A self-care tool, not treatment. A person you can call is one tap away on every page.</dd></div></dl></section>
          <section className="contact" id="contact"><div className="stack"><h2 className="big">Say hello</h2><p>Found a bug, or have an idea for Nim? Write to Shreeya. For urgent support, please use <button className="link" style={{ display: 'inline', padding: 0, minHeight: 0 }} onClick={showHelp}>Get help</button> instead, because messages here are not read right away.</p></div><Contact /></section>
          <footer className="foot-links small"><span className="quiet">MindBuddy © 2026, created by Shreeya S</span><span className="row" style={{ gap: 22 }}><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><a href="https://github.com/shreeyasriram10/mindbuddy" target="_blank" rel="noreferrer">Source code</a></span></footer>
        </div>
      </main>
    </div>
  )
}

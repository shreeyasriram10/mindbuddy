import { motion, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { signOut, useCloud } from '../lib/cloud'
import { useMotionOn } from '../lib/motion'
import idle from '../assets/lottie/nim-idle.json?url'
import celebrate from '../assets/lottie/nim-celebrate.json?url'

/** Nim's 2D animations, made in LottieFiles Creator. The player loads only when one is shown. */
export function NimLottie({ kind = 'idle', className = 'lottie' }: { kind?: 'idle' | 'celebrate'; className?: string }) {
  const box = useRef<HTMLDivElement>(null); const motionOk = useMotionOn()
  useEffect(() => {
    let gone = false; let destroy = () => {}
    void Promise.all([import('lottie-web/build/player/lottie_light'), fetch(kind === 'idle' ? idle : celebrate).then(r => r.json())]).then(([player, animationData]) => {
      if (gone || !box.current) return
      const a = player.default.loadAnimation({ container: box.current, renderer: 'svg', loop: kind === 'idle', autoplay: motionOk, animationData })
      if (!motionOk) a.goToAndStop(kind === 'idle' ? 0 : 40, true)
      destroy = () => a.destroy()
    }).catch(() => { /* decoration only */ })
    return () => { gone = true; destroy() }
  }, [kind, motionOk])
  return <div ref={box} className={className} aria-hidden="true" />
}
export const Loader = ({ full }: { full?: boolean }) => <div className={full ? 'loader full' : 'loader'} role="status"><NimLottie /><p className="quiet">One sec…</p></div>

/** Spring-driven number. Adapted from Subframe Motion Library "animated-number", originally Motion Primitives (MIT, © 2024 ibelick). See SOURCES.md. */
export function CountTo({ value }: { value: number }) {
  const ok = useMotionOn()
  const spring = useSpring(value, { stiffness: 180, damping: 26, mass: 0.7 })
  const shown = useTransform(spring, v => String(Math.round(v)))
  useEffect(() => { if (ok) spring.set(value); else spring.jump(value) }, [value, ok, spring])
  return <><span className="sr">{value}</span><motion.span aria-hidden="true">{shown}</motion.span></>
}

type Toast = { id: number; text: string; undo?: () => void }
let toast: Toast | null = null; let timer: ReturnType<typeof setTimeout>
const subs = new Set<() => void>()
export function say(text: string, undo?: () => void) { toast = { id: Date.now(), text, undo }; subs.forEach(s => s()); clearTimeout(timer); timer = setTimeout(hush, undo ? 7000 : 3800) }
const hush = () => { toast = null; subs.forEach(s => s()) }
export function Toaster() {
  const t = useSyncExternalStore(s => { subs.add(s); return () => { subs.delete(s) } }, () => toast)
  return <div role="status" aria-live="polite">{t && <motion.div key={t.id} className="toast" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}><span style={{ paddingRight: t.undo ? 0 : 10 }}>{t.text}</span>{t.undo && <button onClick={() => { t.undo?.(); hush() }}>Undo</button>}</motion.div>}</div>
}

const openHelp = new Set<() => void>()
export const showHelp = () => openHelp.forEach(f => f())
export function Numbers() {
  return <><a className="call" href="tel:14416"><span><span className="strong">Tele-MANAS</span><br /><span className="small">Free, any time of day, in about 20 Indian languages</span></span><b>14416</b></a>
    <a className="call first" href="tel:112"><span><span className="strong">Emergency</span><br /><span className="small">If someone's in danger right now (India)</span></span><b>112</b></a>
    <p className="small quiet">You can also reach Tele-MANAS on <a href="tel:18008914416">1800-891-4416</a>. Not in India? Call your local emergency number, or find a helpline at <a href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a>.</p></>
}
export function HelpDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const f = () => { if (!ref.current?.open) ref.current?.showModal() }; openHelp.add(f); return () => { openHelp.delete(f) } }, [])
  return <dialog ref={ref} className="help" aria-labelledby="help-title" onClick={e => { if (e.target === ref.current) ref.current.close() }}>
    <h2 id="help-title">Let's get you to a real person</h2>
    <p>You don't need to be sure it's "serious enough" to call. It's okay to call for a friend, too.</p>
    <Numbers />
    <button className="btn soft" onClick={() => ref.current?.close()}>Close</button>
  </dialog>
}
const openLeave = new Set<() => void>()
export const askSignOut = () => openLeave.forEach(f => f())
export function SignOutDialog() {
  const ref = useRef<HTMLDialogElement>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const { email } = useCloud()
  useEffect(() => { const f = () => { setError(''); if (!ref.current?.open) ref.current?.showModal() }; openLeave.add(f); return () => { openLeave.delete(f) } }, [])
  const leave = async (clear: boolean) => { setBusy(true); setError(''); try { await signOut(clear); ref.current?.close(); say(clear ? 'Signed out, and this device is clear' : 'Signed out. Your entries are still on this device') } catch (e) { setError((e as Error).message) } finally { setBusy(false) } }
  return <dialog ref={ref} className="help" aria-labelledby="leave-title" onClick={e => { if (e.target === ref.current) ref.current.close() }}>
    <h2 id="leave-title">Heading off?</h2><p>You're signed in as <b style={{ overflowWrap: 'anywhere' }}>{email}</b>. If other people use this device, clear it on your way out. Everything will be waiting when you sign back in.</p>
    {error && <p className="notice bad" role="alert">{error}</p>}
    <button className="btn" disabled={busy} onClick={() => void leave(false)}>{busy ? 'One sec…' : 'Sign out'}</button><button className="btn soft" disabled={busy} onClick={() => void leave(true)}>Sign out and clear this device</button><button className="link" style={{ justifySelf: 'center' }} onClick={() => ref.current?.close()}>Never mind, stay</button>
  </dialog>
}
export const Empty = ({ title, children }: { title: string; children: ReactNode }) => <div className="empty"><NimLottie /><div><h2>{title}</h2>{children}</div></div>
export function usePageTitle(t: string) { useEffect(() => { document.title = `${t} · MindBuddy` }, [t]) }
export const longDate = (t: number | Date) => new Date(t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
export const time = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

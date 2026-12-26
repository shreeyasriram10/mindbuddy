import { SpeakerHighIcon, SpeakerSlashIcon } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import aurora from '../assets/places/aurora.webp'
import lake from '../assets/places/lake.webp'
import meadow from '../assets/places/meadow.webp'
import rain from '../assets/places/rain.webp'
import { NimLottie, usePageTitle } from '../components/ui'
import { GUIDANCE, PLACES } from '../content/places'
import { bell, playPlace, stopPlace } from '../lib/audio'
import { actions } from '../lib/store'
import { Place } from '../three/Scenes'
import { Stage } from '../three/Stage'

const IMG = { lake, rain, aurora, meadow }
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function Sitting({ place, minutes, close }: { place: (typeof PLACES)[number]; minutes: number; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null); const total = minutes * 60
  const [left, setLeft] = useState(total); const [paused, setPaused] = useState(false); const [sound, setSound] = useState(true); const [guide, setGuide] = useState(true); const [done, setDone] = useState(false)
  const spent = useRef(0); const saved = useRef(false)
  const save = () => { if (!saved.current && spent.current >= 30) { saved.current = true; actions.addSession({ kind: 'meditate', name: place.name, seconds: Math.round(spent.current) }) } }
  useEffect(() => { ref.current?.showModal(); bell(); return stopPlace }, [])
  useEffect(() => { if (sound && !paused && !done) playPlace(place.id); else stopPlace() }, [sound, paused, done, place.id])
  useEffect(() => {
    if (paused || done) return
    let last = performance.now(); let lock: WakeLockSentinel | undefined
    navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => undefined)
    const t = setInterval(() => { const now = performance.now(); spent.current += (now - last) / 1000; last = now; const l = Math.max(0, Math.ceil(total - spent.current)); setLeft(l); if (l === 0) { save(); bell(); setDone(true) } }, 250)
    return () => { clearInterval(t); void lock?.release().catch(() => undefined) }
  }, [paused, done])
  // Each line stays for 9 seconds, then leaves quiet until the next one.
  const at = total - left; const gap = total / GUIDANCE.length; const line = Math.min(GUIDANCE.length - 1, Math.floor(at / gap)); const showing = guide && !done && at - line * gap < Math.min(9, gap - 2)
  const leave = () => { save(); ref.current?.close() }
  return (
    <dialog ref={ref} className="sit" aria-label={`Sitting at ${place.name}`} onClose={() => { save(); close() }}>
      <div className="scene" style={{ background: `url(${IMG[place.id]}) center/cover` }}><Stage className="scene" camera={{ position: [0, 1.25, 5], fov: 42 }}><Place id={place.id} /></Stage></div>
      <AnimatePresence>{showing && <motion.p key={line} className="caption" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.4 }}>{GUIDANCE[line]}</motion.p>}</AnimatePresence>
      {done ? <div className="done" role="status"><NimLottie kind="celebrate" /><h2>{minutes} whole minutes. Well done!</h2><p>Try to carry a bit of that quiet with you. We've ticked it off for today.</p><button className="btn" autoFocus onClick={leave}>I'm back</button></div>
        : <div className="controls"><span className="time" role="timer">{clock(left)}</span><button className="btn" onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</button>
          <button className="btn soft" aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? <SpeakerHighIcon size={20} /> : <SpeakerSlashIcon size={20} />}{sound ? 'Sound on' : 'Sound off'}</button>
          <button className="btn soft" aria-pressed={guide} onClick={() => setGuide(!guide)}>{guide ? 'Words on' : 'Words off'}</button><button className="btn soft" onClick={leave}>Leave</button></div>}
    </dialog>
  )
}
export default function Meditate() {
  usePageTitle('Meditate')
  const [minutes, setMinutes] = useState(2); const [open, setOpen] = useState<(typeof PLACES)[number] | null>(null)
  return (
    <>
      <header><h1>Go somewhere quiet</h1><p className="quiet">How long have you got? Pick that first, then pick a place. Put your earphones in if you can.</p></header>
      <div className="row" role="group" aria-label="Length">{[2, 5, 10, 20].map(m => <button key={m} className="chip" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m} minutes</button>)}</div>
      <div className="places">{PLACES.map(p => <button key={p.id} className="place" onClick={() => setOpen(p)}><img src={IMG[p.id]} alt="" width="960" height="600" /><span className="label"><b>{p.name}</b><span>{p.about}</span></span></button>)}</div>
      {open && <Sitting place={open} minutes={minutes} close={() => setOpen(null)} />}
    </>
  )
}

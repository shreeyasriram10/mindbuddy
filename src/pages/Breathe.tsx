import { useEffect, useRef, useState } from 'react'
import { usePageTitle } from '../components/ui'
import { breathAt, PATTERNS, type Pattern } from '../lib/breath'
import { actions, useData } from '../lib/store'
import { Stage } from '../three/Stage'
import { BreathingNim } from '../three/Scenes'

const MINUTES = [1, 3, 5]
/** The breath drawn as a hill: up is in, flat is hold, down is out. */
function Shape({ p }: { p: Pattern }) {
  const total = p.steps.reduce((s, [, n]) => s + n, 0); let x = 2, y = 26; let d = `M${x} ${y}`
  for (const [label, n] of p.steps) { const to = x + (n / total) * 116; const end = label === 'Breathe in' ? 4 : label === 'Breathe out' ? 26 : y; d += ` C${(x + to) / 2} ${y} ${(x + to) / 2} ${end} ${to} ${end}`; x = to; y = end }
  return <svg viewBox="0 0 120 30" className="shape" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" /></svg>
}
export default function Breathe() {
  usePageTitle('Breathe')
  const [pattern, setPattern] = useState(PATTERNS[0]); const [minutes, setMinutes] = useState(1)
  const [start, setStart] = useState<number | null>(null); const [cue, setCue] = useState<{ label: string; left: number } | null>(null); const [result, setResult] = useState('')
  const bar = useRef<HTMLElement>(null); const level = useRef(0.35); const total = useData().sessions.filter(s => s.kind === 'breathe').reduce((n, s) => n + s.seconds, 0)

  const finish = (elapsed: number) => {
    const { breaths } = breathAt(pattern, elapsed); setStart(null); setCue(null); level.current = 0.35
    if (elapsed >= 20) { actions.addSession({ kind: 'breathe', name: pattern.name, seconds: Math.round(elapsed) }); setResult(`${breaths} slow ${breaths === 1 ? 'breath' : 'breaths'}. How do you feel? Any different?`) }
    else setResult("That's okay. Come back whenever you want.")
  }
  const end = useRef(finish); end.current = finish
  useEffect(() => {
    if (start === null) return
    let frame = 0; let shown = ''
    const cycle = pattern.steps.reduce((s, [, n]) => s + n, 0); const goal = Math.ceil((minutes * 60) / cycle) * cycle
    const tick = () => {
      const t = (performance.now() - start) / 1000
      if (t >= goal) return end.current(goal)
      const b = breathAt(pattern, t); level.current = b.level; if (bar.current) bar.current.style.transform = `scaleX(${t / goal})`
      const key = b.step + ':' + b.left; if (key !== shown) { shown = key; setCue({ label: b.label, left: b.left }) }
      frame = requestAnimationFrame(tick)
    }
    tick(); return () => cancelAnimationFrame(frame)
  }, [start, pattern, minutes])

  return (
    <>
      <header><h1>Breathe with Nim</h1><p className="quiet">Breathe in while Nim gets bigger, and out while Nim shrinks. If the counting stresses you out, ignore it and just watch.</p></header>
      <section className="breath" aria-label="Breathing exercise">
        <Stage className="scene" camera={{ position: [0, 0, 5.2], fov: 40 }} fallback={null}><BreathingNim level={level} /></Stage>
        <div className="cue"><div className="word" aria-live="polite">{cue?.label ?? (result ? 'Nice one' : 'Ready when you are')}</div><div className="left" aria-hidden="true">{cue?.left ?? '\u00a0'}</div>{cue && <div className="through" aria-hidden="true"><i ref={bar} /></div>}{!cue && result && <p style={{ margin: 'auto', padding: '0 20px' }}>{result}</p>}</div>
        <div className="bar">{start === null ? <button className="btn" onClick={() => { setResult(''); setStart(performance.now()) }}>Start</button> : <button className="btn" onClick={() => finish((performance.now() - start) / 1000)}>Stop</button>}
          {MINUTES.map(m => <button key={m} className="btn soft" aria-pressed={minutes === m} disabled={start !== null} style={minutes === m ? { background: '#fff' } : undefined} onClick={() => setMinutes(m)}>{m} min</button>)}</div>
      </section>
      <section className="stack"><h2>Pick a pace</h2><div className="options">{PATTERNS.map(p => <button key={p.id} className="option" aria-pressed={pattern.id === p.id} disabled={start !== null} onClick={() => { setPattern(p); setResult('') }}><Shape p={p} /><span className="strong">{p.name}</span><span className="small quiet">{p.about}</span></button>)}</div>
        <p className="small quiet">{total >= 60 ? `You and Nim have done ${Math.round(total / 60)} minutes together so far. ` : ''}If you get dizzy, stop and breathe normally. If you're pregnant or have a heart or lung condition, skip the ones where you hold your breath and check with your doctor.</p></section>
    </>
  )
}

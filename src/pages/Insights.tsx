import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { SkyIcon } from '../components/Sky'
import { Empty, usePageTitle } from '../components/ui'
import { addDays, daily, distribution, habitEffects, MOOD_VALUE, nearestMood, type DayPoint } from '../lib/data'
import { useData } from '../lib/store'
import { MOODS } from '../lib/types'
import { MOOD_LABEL } from '../three/weather'

const L = 78, R = 14, T = 16, B = 34
const short = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
/** Moods sit on even steps, because they are an order and not a measurement. */
const rank = (v: number) => { const s = [...MOODS].reverse(); for (let i = 1; i < s.length; i++) { const a = MOOD_VALUE[s[i - 1]], b = MOOD_VALUE[s[i]]; if (v <= b) return i - 1 + Math.max(0, (v - a) / (b - a)) } return 4 }

function Chart({ days }: { days: DayPoint[] }) {
  const [at, setAt] = useState<number | null>(null); const [W, setW] = useState(860); const box = useRef<HTMLDivElement>(null); const H = W < 500 ? 250 : 300
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width)))); ro.observe(box.current!); return () => ro.disconnect() }, [])
  const x = (i: number) => L + (i / Math.max(1, days.length - 1)) * (W - L - R - 12) + 6; const y = (v: number) => T + (1 - rank(v) / 4) * (H - T - B)
  const runs: number[][] = []; days.forEach((p, i) => { if (p.avg === null) return; const run = runs.at(-1); if (run && run.at(-1) === i - 1) run.push(i); else runs.push([i]) })
  const every = Math.ceil(days.length / (W < 500 ? 3 : 7)); const p = at === null ? null : days[at]
  const known = days.flatMap((d, i) => (d.avg === null ? [] : [i]))
  const nearest = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - b.left) / b.width) * W; setAt(known.reduce((a, i) => (Math.abs(x(i) - px) < Math.abs(x(a) - px) ? i : a), known[0])) }
  const step = (n: number) => { const k = at === null ? known.length - 1 : Math.min(known.length - 1, Math.max(0, known.indexOf(at) + n)); setAt(known[k]) }
  return (
    <div className="chart" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label="Average mood for each day. Use the arrow keys to read each day, or open the table below." onPointerMove={nearest} onPointerDown={nearest} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={e => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1) } if (e.key === 'ArrowRight') { e.preventDefault(); step(1) } }}>
        {MOODS.map(m => <g key={m}><line x1={L} x2={W - R} y1={y(MOOD_VALUE[m])} y2={y(MOOD_VALUE[m])} stroke="var(--line)" /><text x={L - 12} y={y(MOOD_VALUE[m]) + 4} textAnchor="end">{MOOD_LABEL[m]}</text></g>)}
        {days.map((d, i) => (days.length - 1 - i) % every === 0 && <text key={d.day} x={x(i)} y={H - 6} textAnchor={i === days.length - 1 ? 'end' : 'middle'}>{short(d.date)}</text>)}
        {p && <line x1={x(at!)} x2={x(at!)} y1={T} y2={H - B} stroke="var(--ink-2)" strokeDasharray="3 4" />}
        {runs.filter(r => r.length > 1).map(r => <polyline key={r[0]} points={r.map(i => `${x(i)},${y(days[i].avg!)}`).join(' ')} fill="none" stroke="var(--ink-2)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
        {known.map(i => <circle key={i} cx={x(i)} cy={y(days[i].avg!)} r={at === i ? 8 : days.length / W > 0.05 ? 4 : 6} fill={`var(--${days[i].mood})`} stroke="var(--solid)" strokeWidth="2" />)}
      </svg>
      {p && <div className="tip" style={{ left: `clamp(80px, ${(x(at!) / W) * 100}%, calc(100% - 80px))`, top: `${(y(p.avg!) / H) * 100}%` }} role="status"><b>{MOOD_LABEL[p.mood!]}</b><br />{short(p.date)}, {p.count} {p.count === 1 ? 'check-in' : 'check-ins'}</div>}
    </div>
  )
}
export default function Insights() {
  usePageTitle("How you've been")
  const data = useData(); const [range, setRange] = useState(30)
  const days = daily(data, range); const since = addDays(Date.now(), -range + 1).setHours(0, 0, 0, 0); const shares = distribution(data, since); const total = shares.reduce((n, s) => n + s.count, 0)
  const top = Math.max(...shares.map(s => s.count)); const most = shares.filter(s => s.count === top); const effects = habitEffects(data)
  const sat = data.sessions.filter(s => s.t >= since); const mins = (k: string) => Math.round(sat.filter(s => s.kind === k).reduce((n, s) => n + s.seconds, 0) / 60)
  if (!data.moods.length) return <><header><h1>How you've been</h1></header><section className="panel"><Empty title="Nothing here yet"><p>Check in a few times and you'll start to see patterns. It only ever counts what you've told it, so no guessing.</p><Link className="btn" to="/app">Check in now</Link></Empty></section></>
  return (
    <>
      <header className="row between" style={{ display: 'flex' }}><h1>How you've been</h1><div className="row" role="group" aria-label="Period" style={{ gap: 6 }}>{[7, 30, 90].map(n => <button key={n} className="chip" aria-pressed={range === n} onClick={() => setRange(n)}>{n} days</button>)}</div></header>
      {total ? <section className="panel stack"><div><h2>{most.length === 1 ? `Mostly ${MOOD_LABEL[most[0].mood].toLowerCase()}, these last ${range} days` : `A bit of everything, these last ${range} days`}</h2><p className="quiet">{total} {total === 1 ? 'check-in' : 'check-ins'} on {days.filter(d => d.count).length} {days.filter(d => d.count).length === 1 ? 'day' : 'days'}. Each dot is one day. If there's a gap, you didn't check in, and that's fine.</p></div><Chart days={days} />
        <details><summary className="link">Show me the numbers</summary><div style={{ maxHeight: 280, overflow: 'auto' }}><table><thead><tr><th>Day</th><th>Average mood</th><th>Check-ins</th></tr></thead><tbody>{days.filter(d => d.mood).reverse().map(d => <tr key={d.day}><td>{short(d.date)}</td><td>{MOOD_LABEL[d.mood!]}</td><td>{d.count}</td></tr>)}</tbody></table></div></details></section>
        : <section className="panel"><p>You haven't checked in for {range} days. Try looking further back.</p></section>}
      <div className="two">
        {total > 0 && <section className="panel stack"><h2>What came up most</h2><div>{shares.map(s => <div className="bar-row" key={s.mood}><span className="row" style={{ gap: 8, flexWrap: 'nowrap' }}><SkyIcon mood={s.mood} size={28} />{MOOD_LABEL[s.mood]}</span><div className="track"><i style={{ width: `${s.share * 100}%`, '--c': `var(--${s.mood})` } as React.CSSProperties} /></div><span className="small quiet">{s.count} ({Math.round(s.share * 100)}%)</span></div>)}</div></section>}
        <section className="panel stack"><h2>Time you took for yourself</h2>{sat.length ? <p style={{ fontSize: '1.15rem' }}>{mins('breathe')} min breathing and {mins('meditate')} min sitting quietly.</p> : <p>None yet. Even one minute counts.</p>}<div className="row" style={{ gap: 22 }}><Link className="link" to="/app/breathe">Breathe</Link><Link className="link" to="/app/meditate">Meditate</Link></div></section>
      </div>
      <section className="panel stack"><h2>Do the little things help?</h2>{effects.length ? <><table><thead><tr><th>Habit</th><th>When you did it</th><th>When you didn't</th></tr></thead><tbody>{effects.map(e => <tr key={e.habit}><td>{e.habit}</td><td>{MOOD_LABEL[nearestMood(e.with)]}</td><td>{MOOD_LABEL[nearestMood(e.without)]}</td></tr>)}</tbody></table><p className="small quiet">This is your average mood over the last 90 days. It might be a coincidence, but it's interesting, right?</p></> : <p className="quiet">Keep going! Once you've got about four days with a habit and four without, you'll see how your mood compares.</p>}</section>
      <p className="small quiet">This isn't a diagnosis, just your own notes added up. If the low days go on for two weeks or more, please talk to a doctor or a counsellor.</p>
    </>
  )
}

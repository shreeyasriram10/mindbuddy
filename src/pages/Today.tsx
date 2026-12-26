import { ArrowsClockwiseIcon, BookmarkSimpleIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { SkyIcon } from '../components/Sky'
import { CountTo, longDate, NimLottie, say, time, usePageTitle } from '../components/ui'
import { MOOD_MESSAGE, TAGS, THOUGHTS, TIPS } from '../content/words'
import { daily, dayKey, doneOn, habitStreak, markKey, wellnessScore } from '../lib/data'
import { actions, getData, replaceData, useData } from '../lib/store'
import { MOODS, type Mood } from '../lib/types'
import { MOOD_LABEL, MOOD_SKY } from '../three/weather'

const Globe = lazy(() => import('../components/Globe'))
const next = (list: string[], now: string) => { const rest = list.filter(x => x !== now); return rest[Math.floor(Math.random() * rest.length)] }
const greeting = (h = new Date().getHours()) => (h < 5 ? 'Still up?' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening')

/** The score as a sunrise: the higher the number, the higher the sun. */
function Sunrise({ score }: { score: number }) {
  const a = Math.PI * (1 - score / 200), x = 130 + Math.cos(a) * 96, y = 112 - Math.sin(a) * 88
  return (
    <svg viewBox="0 0 260 128" className="sunrise" aria-hidden="true">
      <path d="M34 112a96 88 0 0 1 192 0" fill="none" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round" />
      <motion.g initial={false} animate={{ x, y }} transition={{ type: 'spring', stiffness: 70, damping: 16 }}><circle r="26" fill="#ffc24b" opacity=".28" /><circle r="16" fill="#ffc24b" /></motion.g>
      <path d="M0 112c40-16 72 6 112-4s88-14 148 2v18H0z" fill="currentColor" opacity=".2" /><path d="M0 120c60-12 110 4 160-3s70-4 100 0v11H0z" fill="currentColor" opacity=".28" />
    </svg>
  )
}

export default function Today() {
  usePageTitle('Today')
  const data = useData(); const day = dayKey()
  const todays = data.moods.filter(e => dayKey(e.t) === day); const last = todays.at(-1)
  const [preview, setPreview] = useState<Mood | null>(null); const [current, setCurrent] = useState<string | null>(null)
  const entry = data.moods.find(e => e.id === current)
  const mood = preview ?? last?.m ?? 'good'
  const [thought, setThought] = useState(() => THOUGHTS[new Date().getDate() % THOUGHTS.length]); const [tip, setTip] = useState(() => TIPS[new Date().getDate() % TIPS.length])
  const [adding, setAdding] = useState(false); const [habit, setHabit] = useState('')
  const done = doneOn(data, day).length; const all = data.habits.length > 0 && done === data.habits.length
  const score = wellnessScore(data); const saved = data.thoughts.some(t => t.text === thought); const week = daily(data, 7)

  const undoable = (text: string, run: () => void) => { const before = getData(); run(); say(text, () => { const now = getData(); const deleted = Object.fromEntries(Object.entries(now.deleted).filter(([id]) => id in before.deleted)); const t = Date.now()
    replaceData({ ...now, deleted, moods: before.moods.map(e => now.moods.find(n => n.id === e.id) ?? { ...e, u: t }), habits: before.habits.map(h => now.habits.find(n => n.id === h.id) ?? { ...h, u: t }) }) }) }

  return (
    <>
      <section className="window" data-mood={mood} aria-labelledby="ask">
        <div className="say">
          <div className="stack" style={{ gap: 12 }}><p className="strong">{greeting()}. It's {longDate(Date.now())}.</p><h1 id="ask">What's the weather like in there?</h1>
            <p aria-live="polite" style={{ fontSize: '1.08rem' }}>{entry ? MOOD_MESSAGE[entry.m] : last ? `Last time you checked in was ${time(last.t)}, and you were feeling ${MOOD_LABEL[last.m].toLowerCase()}. Still the same?` : "Pick whichever feels closest. There's no wrong answer."}</p></div>
          <div className="stack">
            <div className="moods" role="group" aria-label="How are you feeling?" onPointerLeave={() => setPreview(null)}>
              {MOODS.map(m => <button key={m} className="mood" style={{ '--c': `var(--${m})` } as React.CSSProperties} aria-pressed={entry?.m === m} title={MOOD_SKY[m]}
                onPointerEnter={e => e.pointerType === 'mouse' && setPreview(m)} onFocus={() => setPreview(m)} onBlur={() => setPreview(null)}
                onClick={() => { setPreview(null); setCurrent(actions.addMood(m)) }}><SkyIcon mood={m} size={40} />{MOOD_LABEL[m]}</button>)}
            </div>
            <AnimatePresence initial={false}>{entry && (
              <motion.div key={entry.id} className="stack" style={{ gap: 12, overflow: 'hidden', padding: 4, margin: -4 }} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28 }}>
                <p className="strong" id="why">What's it about?</p>
                <div className="row" style={{ gap: 6 }} role="group" aria-labelledby="why">{TAGS.map(t => { const on = !!entry.tags?.includes(t); return <button key={t} className="chip small" aria-pressed={on} onClick={() => actions.editMood(entry.id, { tags: on ? entry.tags!.filter(x => x !== t) : [...(entry.tags ?? []), t] })}>{t}</button> })}</div>
                <label className="field"><span className="sr">Add a note</span><input className="input" maxLength={2000} placeholder="Want to say more? Only you will see it." defaultValue={entry.note} onChange={e => actions.editMood(entry.id, { note: e.target.value })} /></label>
                <div className="row"><span className="small strong">It's saving as you type.</span><button className="link small" style={{ color: 'inherit', textDecoration: 'underline' }} onClick={() => { setCurrent(null); undoable('Check-in removed', () => actions.removeMood(entry.id)) }}>Oops, remove this one</button></div>
              </motion.div>)}</AnimatePresence>
          </div>
        </div>
        <Suspense fallback={<div className="globe" />}><Globe mood={mood} /></Suspense>
      </section>

      <div className="today">
        <div className="col">
          <section className="panel stack" aria-labelledby="week">
            <div className="row between"><h2 id="week">Your week</h2><Link className="link" to="/app/insights">See more</Link></div>
            <ol className="week">{week.map(p => <li key={p.day} className={p.day === day ? 'now' : ''}><span className="small">{p.day === day ? 'Today' : p.date.toLocaleDateString(undefined, { weekday: 'short' })}</span>{p.mood ? <SkyIcon mood={p.mood} size={44} title={MOOD_LABEL[p.mood]} /> : <span className="blank" role="img" aria-label="No check-in" />}</li>)}</ol>
            {todays.length > 0 && <ul className="log-list">{[...todays].reverse().map(e => <li key={e.id}><SkyIcon mood={e.m} size={26} /><span><b>{MOOD_LABEL[e.m]}</b> <span className="quiet small">at {time(e.t)}</span>{(e.tags?.length || e.note) && <span className="note">{[e.tags?.join(', '), e.note].filter(Boolean).join('. ')}</span>}</span></li>)}</ul>}
          </section>
          <section className="panel" aria-labelledby="habits">
            <div className="row between" style={{ paddingBottom: 12 }}><h2 id="habits">Little things for today</h2><span className="quiet small">{done === 0 ? 'None yet, and that\'s fine' : `${done} of ${data.habits.length} done`}</span></div>
            {data.habits.map(h => { const on = !!data.marks[markKey(day, h.id)]?.done; const streak = habitStreak(data, h.id); return (
              <div className="habit" key={h.id}><label><input type="checkbox" checked={on} onChange={() => actions.toggleHabit(h.id)} />{h.name}</label>
                {streak > 1 && <span className="streak small">{streak} days running</span>}
                <button className="icon-btn quiet" aria-label={`Remove ${h.name}`} onClick={() => undoable(`${h.name} removed`, () => actions.removeHabit(h.id))}><XIcon size={17} /></button></div>) })}
            {adding ? <form className="row" style={{ paddingTop: 16, borderTop: '1px solid var(--line)', flexWrap: 'nowrap' }} onSubmit={e => { e.preventDefault(); if (habit.trim()) { actions.addHabit(habit); setHabit('') } setAdding(false) }}><input className="input" autoFocus aria-label="New habit" maxLength={80} placeholder="Something small, like calling home" value={habit} onChange={e => setHabit(e.target.value)} /><button className="btn">Add</button></form>
              : <button className="link" style={{ marginTop: 8 }} onClick={() => setAdding(true)}><PlusIcon weight="bold" />Add your own</button>}
            {all && <div className="row" style={{ marginTop: 8 }}><NimLottie kind="celebrate" className="lottie" /><p style={{ flex: 1, minWidth: 180 }}><b>Look at you, all done!</b><br />Nim's having a little party. The list starts fresh tomorrow.</p></div>}
          </section>
        </div>
        <div className="col">
          <section className="panel score" aria-label="Wellness score">
            {score === null ? <div className="stack" style={{ gap: 8 }}><h2>Your sun comes up after your first check-in</h2><p>Tell Nim how you're feeling and it'll start to rise.</p></div> : <><Sunrise score={score} /><div className="stack" style={{ gap: 6 }}><p className="num"><CountTo value={score} /><span>out of 100</span></p><p>That's from your last five moods and today's little things. Don't take it too seriously, it's just a nudge.</p></div></>}
          </section>
          <section className="panel thought stack" aria-label="A kind thought"><p className="display">{thought}</p>
            <div className="row" style={{ gap: 22 }}><button className="link" onClick={() => setThought(next(THOUGHTS, thought))}><ArrowsClockwiseIcon weight="bold" />Another one</button><button className="link" aria-pressed={saved} onClick={() => { actions.toggleThought(thought); say(saved ? 'Removed from your saved ones' : "Saved. You'll find it in Settings.") }}><BookmarkSimpleIcon weight={saved ? 'fill' : 'bold'} />{saved ? 'Saved' : 'Save'}</button></div></section>
          <section className="panel stack" style={{ gap: 6 }}><h3>Got two minutes?</h3><p>{tip}</p><div className="row" style={{ gap: 22 }}><button className="link" onClick={() => setTip(next(TIPS, tip))}>Not that one</button><Link className="link" to="/app/breathe">Breathe instead</Link></div></section>
        </div>
      </div>
    </>
  )
}

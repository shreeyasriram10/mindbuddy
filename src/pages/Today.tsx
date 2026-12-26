import { BookmarkSimpleIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { CountTo, longDate, NimLottie, say, time, usePageTitle } from '../components/ui'
import { MOOD_MESSAGE, TAGS, THOUGHTS, TIPS } from '../content/words'
import { dayKey, doneOn, habitStreak, markKey, wellnessScore } from '../lib/data'
import { actions, getData, replaceData, useData } from '../lib/store'
import { MOODS, type Mood } from '../lib/types'
import { MOOD_LABEL, MOOD_SKY } from '../three/weather'

const Globe = lazy(() => import('../components/Globe'))
const next = (list: string[], now: string) => { const rest = list.filter(x => x !== now); return rest[Math.floor(Math.random() * rest.length)] }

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
  const score = wellnessScore(data); const saved = data.thoughts.some(t => t.text === thought)

  const undoable = (text: string, run: () => void) => { const before = getData(); run(); say(text, () => { const now = getData(); const deleted = Object.fromEntries(Object.entries(now.deleted).filter(([id]) => id in before.deleted)); const t = Date.now()
    replaceData({ ...now, deleted, moods: before.moods.map(e => now.moods.find(n => n.id === e.id) ?? { ...e, u: t }), habits: before.habits.map(h => now.habits.find(n => n.id === h.id) ?? { ...h, u: t }) }) }) }

  return (
    <>
      <section className="window" data-mood={mood} aria-labelledby="ask">
        <div className="say">
          <div className="stack" style={{ gap: 12 }}><p className="strong">{longDate(Date.now())}</p><h1 id="ask">What is the weather like in there?</h1>
            <p aria-live="polite">{entry ? MOOD_MESSAGE[entry.m] : last ? `You last checked in at ${time(last.t)}: ${MOOD_LABEL[last.m].toLowerCase()}. Check in again whenever it changes.` : 'Pick the sky that is closest. You can add a note after.'}</p></div>
          <div className="stack">
            <div className="moods" role="group" aria-label="Choose a mood" onPointerLeave={() => setPreview(null)}>
              {MOODS.map(m => <button key={m} className="mood" style={{ '--c': `var(--${m})` } as React.CSSProperties} aria-pressed={entry?.m === m} title={MOOD_SKY[m]}
                onPointerEnter={e => e.pointerType === 'mouse' && setPreview(m)} onFocus={() => setPreview(m)} onBlur={() => setPreview(null)}
                onClick={() => { setPreview(null); setCurrent(actions.addMood(m)) }}><span className="dot" />{MOOD_LABEL[m]}</button>)}
            </div>
            <AnimatePresence initial={false}>{entry && (
              <motion.div key={entry.id} className="stack" style={{ gap: 12, overflow: 'hidden' }} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28 }}>
                <div className="row" style={{ gap: 6 }} role="group" aria-label="What is it about?">{TAGS.map(t => { const on = !!entry.tags?.includes(t); return <button key={t} className="chip small" aria-pressed={on} onClick={() => actions.editMood(entry.id, { tags: on ? entry.tags!.filter(x => x !== t) : [...(entry.tags ?? []), t] })}>{t}</button> })}</div>
                <label className="field"><span className="sr">Add a note</span><input className="input" maxLength={2000} placeholder="Add a note, if you like" defaultValue={entry.note} onChange={e => actions.editMood(entry.id, { note: e.target.value })} /></label>
                <div className="row"><span className="small strong">Saved as you type</span><button className="link small" style={{ color: 'inherit', textDecoration: 'underline' }} onClick={() => { setCurrent(null); undoable('Check-in removed', () => actions.removeMood(entry.id)) }}>Remove this check-in</button></div>
              </motion.div>)}</AnimatePresence>
          </div>
        </div>
        <Suspense fallback={<div className="globe" />}><Globe mood={mood} /></Suspense>
      </section>

      <div className="today">
        <div className="col">
          <section className="panel" aria-labelledby="habits">
            <div className="row between" style={{ paddingBottom: 12 }}><h2 id="habits">Small things today</h2><span className="quiet small">{done} of {data.habits.length} done</span></div>
            {data.habits.map(h => { const on = !!data.marks[markKey(day, h.id)]?.done; const streak = habitStreak(data, h.id); return (
              <div className="habit" key={h.id}><label><input type="checkbox" checked={on} onChange={() => actions.toggleHabit(h.id)} />{h.name}</label>
                {streak > 1 && <span className="quiet small">{streak} days in a row</span>}
                <button className="icon-btn quiet" aria-label={`Remove ${h.name}`} onClick={() => undoable(`${h.name} removed`, () => actions.removeHabit(h.id))}><TrashIcon size={18} /></button></div>) })}
            {adding ? <form className="row" style={{ paddingTop: 16, borderTop: '1px solid var(--line)', flexWrap: 'nowrap' }} onSubmit={e => { e.preventDefault(); if (habit.trim()) { actions.addHabit(habit); setHabit('') } setAdding(false) }}><input className="input" autoFocus aria-label="New habit" maxLength={80} placeholder="Something small and doable" value={habit} onChange={e => setHabit(e.target.value)} /><button className="btn">Add</button></form>
              : <button className="link" style={{ marginTop: 8 }} onClick={() => setAdding(true)}><PlusIcon weight="bold" />Add a habit</button>}
            {all && <div className="row" style={{ marginTop: 8 }}><NimLottie kind="celebrate" className="lottie" /><p style={{ flex: 1, minWidth: 180 }}><b>All done for today.</b><br />Nim is delighted. These reset at midnight.</p></div>}
          </section>
          {todays.length > 0 && <section className="panel stack" style={{ gap: 6 }} aria-labelledby="log"><h2 id="log">Today's sky so far</h2>
            {[...todays].reverse().map(e => <div key={e.id} className="row" style={{ alignItems: 'baseline', flexWrap: 'nowrap', padding: '8px 0' }}><span className="dot" style={{ '--c': `var(--${e.m})` } as React.CSSProperties} /><span className="strong" style={{ minWidth: 76 }}>{MOOD_LABEL[e.m]}</span><span className="quiet small" style={{ whiteSpace: 'nowrap' }}>{time(e.t)}</span><span style={{ overflowWrap: 'anywhere' }}>{[e.tags?.join(', '), e.note].filter(Boolean).join('. ')}</span></div>)}</section>}
        </div>
        <div className="col">
          <section className="panel score stack" style={{ gap: 8 }} aria-label="Wellness score">
            {score === null ? <><h2>Your score starts with a check-in</h2><p>It uses your last five moods and today's habits. Nothing is made up before that.</p></> : <><div className="num"><CountTo value={score} /></div><p>Wellness score out of 100, from your last five moods and today's habits. It is a nudge, not a grade.</p></>}
          </section>
          <section className="panel stack" aria-label="A thought"><p className="display" style={{ fontSize: '1.55rem', minHeight: '3.3em' }}>{thought}</p>
            <div className="row" style={{ gap: 22 }}><button className="link" onClick={() => setThought(next(THOUGHTS, thought))}>Another one</button><button className="link" aria-pressed={saved} onClick={() => { actions.toggleThought(thought); say(saved ? 'Removed from saved thoughts' : 'Saved. Find it in Settings.') }}><BookmarkSimpleIcon weight={saved ? 'fill' : 'bold'} />{saved ? 'Saved' : 'Save'}</button></div></section>
          <section className="panel stack" style={{ gap: 6 }}><h3>Try this</h3><p>{tip}</p><div className="row" style={{ gap: 22 }}><button className="link" onClick={() => setTip(next(TIPS, tip))}>New tip</button><Link className="link" to="/app/breathe">Breathe for a minute</Link></div></section>
        </div>
      </div>
    </>
  )
}

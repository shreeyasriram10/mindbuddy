import { PaperPlaneRightIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Numbers, usePageTitle } from '../components/ui'
import { api, ApiError, useCloud } from '../lib/cloud'
import { crisisReply, localReply, type Reply } from '../lib/companion'
import { looksLikeCrisis } from '../lib/safety'
import { Nim } from '../three/Nim'
import { Stage } from '../three/Stage'

const STARTERS = ["It's been a long day", "I can't sleep", "I'm worried about an exam", 'Something good happened!']
type Msg = { id: number; me: boolean } & Reply
const HELLO: Msg = { id: 0, me: false, text: "Hey, I'm Nim. How's the weather in there today?" }
export default function Talk() {
  usePageTitle('Talk to Nim')
  const { features } = useCloud(); const canAI = !!features?.companion
  const [ai, setAi] = useState(false); const [log, setLog] = useState<Msg[]>([HELLO]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null); const turn = useRef(0); const n = useRef(1)
  // Show the start of a long reply, such as the helplines, and not its end.
  useEffect(() => { const box = end.current?.parentElement; const last = box?.querySelector<HTMLElement>('.msg:last-of-type'); if (box) box.scrollTo({ top: last && last.offsetHeight > box.clientHeight - 40 ? last.offsetTop - box.offsetTop - 8 : box.scrollHeight, behavior: 'smooth' }) }, [log, busy])
  const grave = log.some(m => m.crisis)
  const add = (m: Omit<Msg, 'id'>) => setLog(l => [...l, { ...m, id: n.current++ }])
  const send = async (from = text) => {
    const said = from.trim(); if (!said) return
    // Help is shown at once, even while a reply is on its way.
    if (looksLikeCrisis(said)) { setText(''); add({ me: true, text: said }); add({ me: false, ...crisisReply }); return }
    if (busy) return
    setText(''); add({ me: true, text: said })
    setBusy(true)
    if (ai && canAI) {
      try {
        const messages = [...log.slice(1).filter(m => !m.crisis), { me: true, text: said }].slice(-12).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.text }))
        const r = await api<{ reply: string | null; crisis: boolean }>('companion', 'POST', { messages })
        add({ me: false, ...(r.crisis ? crisisReply : { text: r.reply! }) })
      } catch (e) { const r = localReply(said, turn.current++); add({ me: false, ...r, text: `${e instanceof ApiError ? e.message : "The AI didn't answer."} So here's one of mine instead.\n\n${r.text}` }) }
    } else { await new Promise(r => setTimeout(r, 550)); add({ me: false, ...localReply(said, turn.current++) }) }
    setBusy(false)
  }
  return (
    <>
      <header><h1>Talk to Nim</h1><p className="quiet">Nim's a good listener, but not a person or a therapist. This chat isn't saved, so it's gone once you leave.</p></header>
      {canAI && <div className="notice row between"><p className="small" style={{ flex: 1, minWidth: 220 }}>{ai ? "AI replies are on, so what you type here goes to an AI service through Vercel. Best to leave out names and private stuff." : "Right now Nim uses replies we wrote ahead of time, and nothing you type leaves this device."}</p><button className="btn soft" role="switch" aria-checked={ai} onClick={() => setAi(!ai)}>{ai ? 'Turn AI replies off' : 'Turn AI replies on'}</button></div>}
      <section className="talk" data-mood={grave ? 'neutral' : 'good'} aria-label="Chat">
        <Stage className="nim-stage" camera={{ position: [0, 0, 3.7], fov: 30 }}><Nim position={[0, -0.02, 0]} smile={grave ? 0.05 : busy ? 0.15 : 0.6} /></Stage>
        <div className="log" role="log" aria-live="polite">
          {log.map(m => <div key={m.id} className={`msg ${m.me ? 'me' : 'nim'}`}><span className="sr">{m.me ? 'You:' : 'Nim:'}</span><p>{m.text}</p>{m.crisis && <Numbers />}{m.links && <div className="row" style={{ gap: 8 }}>{m.links.map(l => <Link key={l.to} className="chip small" style={{ textDecoration: 'none' }} to={l.to}>{l.label}</Link>)}</div>}</div>)}
          {busy && <div className="msg nim quiet" aria-hidden="true">Nim's thinking…</div>}<span ref={end} />
        </div>
        {log.length === 1 && <div className="starters" role="group" aria-label="Not sure what to say?">{STARTERS.map(s => <button key={s} className="chip" onClick={() => void send(s)}>{s}</button>)}</div>}
        <svg className="hills" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90c120-60 220 10 360-20s260-60 440 0v90H0z" fill="#7ed0a8" opacity=".55" /><path d="M0 120c160-40 300 20 460-6s230-30 340 6v40H0z" fill="#4fb892" opacity=".6" /></svg>
        <form className="say-box" onSubmit={e => { e.preventDefault(); void send() }}><textarea className="input" rows={1} aria-label="Your message" maxLength={1200} placeholder="Type whatever's on your mind" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }} /><button className="btn" aria-label="Send" disabled={!text.trim()}><PaperPlaneRightIcon size={22} weight="fill" /></button></form>
      </section>
    </>
  )
}

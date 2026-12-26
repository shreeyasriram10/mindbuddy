import { PaperPlaneRightIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Numbers, usePageTitle } from '../components/ui'
import { api, ApiError, useCloud } from '../lib/cloud'
import { crisisReply, localReply, type Reply } from '../lib/companion'
import { looksLikeCrisis } from '../lib/safety'
import { Nim } from '../three/Nim'
import { Stage } from '../three/Stage'

type Msg = { id: number; me: boolean } & Reply
const HELLO: Msg = { id: 0, me: false, text: 'Hello, I am Nim. How is the weather in there today?' }
export default function Talk() {
  usePageTitle('Talk to Nim')
  const { features } = useCloud(); const canAI = !!features?.companion
  const [ai, setAi] = useState(false); const [log, setLog] = useState<Msg[]>([HELLO]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null); const turn = useRef(0); const n = useRef(1)
  // Show the start of a long reply, such as the helplines, and not its end.
  useEffect(() => { const box = end.current?.parentElement; const last = box?.querySelector<HTMLElement>('.msg:last-of-type'); if (box) box.scrollTo({ top: last && last.offsetHeight > box.clientHeight - 40 ? last.offsetTop - box.offsetTop - 8 : box.scrollHeight, behavior: 'smooth' }) }, [log, busy])
  const grave = log.some(m => m.crisis)
  const add = (m: Omit<Msg, 'id'>) => setLog(l => [...l, { ...m, id: n.current++ }])
  const send = async () => {
    const said = text.trim(); if (!said) return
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
      } catch (e) { const r = localReply(said, turn.current++); add({ me: false, ...r, text: `${e instanceof ApiError ? e.message : 'The AI service did not answer.'} Here is one of my own replies instead.\n\n${r.text}` }) }
    } else { await new Promise(r => setTimeout(r, 550)); add({ me: false, ...localReply(said, turn.current++) }) }
    setBusy(false)
  }
  return (
    <>
      <header><h1>Talk to Nim</h1><p className="quiet">Nim is software, not a therapist. This chat is not saved and is gone when you leave the page.</p></header>
      {canAI && <div className="notice row between"><p className="small" style={{ flex: 1, minWidth: 220 }}>{ai ? 'AI replies are on. What you write in this chat is sent to an AI service through Vercel. Leave out names and private details.' : 'Nim is using replies written in advance. Nothing you write leaves this device.'}</p><button className="btn soft" role="switch" aria-checked={ai} onClick={() => setAi(!ai)}>{ai ? 'Turn AI replies off' : 'Turn AI replies on'}</button></div>}
      <section className="talk" data-mood="neutral" aria-label="Chat">
        <Stage className="nim-stage" camera={{ position: [0, 0, 3.7], fov: 30 }}><Nim position={[0, -0.02, 0]} smile={grave ? 0.05 : busy ? 0.15 : 0.6} /></Stage>
        <div className="log" role="log" aria-live="polite">
          {log.map(m => <div key={m.id} className={`msg ${m.me ? 'me' : 'nim'}`}><span className="sr">{m.me ? 'You:' : 'Nim:'}</span><p>{m.text}</p>{m.crisis && <Numbers />}{m.links && <div className="row" style={{ gap: 8 }}>{m.links.map(l => <Link key={l.to} className="chip small" style={{ textDecoration: 'none' }} to={l.to}>{l.label}</Link>)}</div>}</div>)}
          {busy && <div className="msg nim quiet" aria-hidden="true">Nim is thinking…</div>}<span ref={end} />
        </div>
        <form className="say-box" onSubmit={e => { e.preventDefault(); void send() }}><textarea className="input" rows={1} aria-label="Your message" maxLength={1200} placeholder="Say it however it comes out" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }} /><button className="btn" aria-label="Send" disabled={!text.trim()}><PaperPlaneRightIcon size={22} weight="fill" /></button></form>
      </section>
    </>
  )
}

import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { NimDrawing } from '../components/Sky'
import { longDate, say, time, usePageTitle } from '../components/ui'
import { PROMPTS } from '../content/words'
import { actions, getData, replaceData, useData } from '../lib/store'

export default function Journal() {
  usePageTitle('Journal')
  const data = useData(); const [open, setOpen] = useState<string | null>(null); const [text, setText] = useState(''); const [find, setFind] = useState('')
  const [prompt, setPrompt] = useState(() => PROMPTS[new Date().getDate() % PROMPTS.length]); const [state, setState] = useState<'idle' | 'typing' | 'saved'>('idle')
  const pending = useRef<{ id: string | null; text: string; prompt: string } | null>(null); const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const entry = data.journal.find(e => e.id === open)
  const flush = () => { clearTimeout(timer.current); const p = pending.current; pending.current = null; if (!p || (!p.id && !p.text.trim())) return null; const id = actions.saveJournal(p.id, p.text, p.prompt); setState('saved'); return id }
  useEffect(() => { const f = () => { flush() }; addEventListener('pagehide', f); return () => { removeEventListener('pagehide', f); f() } }, [])
  const write = (v: string) => { setText(v); setState('typing'); pending.current = { id: open, text: v, prompt }; clearTimeout(timer.current); timer.current = setTimeout(() => { const id = flush(); if (id) setOpen(id) }, 600) }
  const go = (id: string | null) => { flush(); setOpen(id); setText(id ? getData().journal.find(e => e.id === id)?.body ?? '' : ''); setState('idle') }
  const list = [...data.journal].reverse().filter(e => (e.body + (e.prompt ?? '')).toLowerCase().includes(find.toLowerCase()))
  const remove = () => { if (!entry) return; pending.current = null; clearTimeout(timer.current); actions.removeJournal(entry.id); go(null); say('Page deleted', () => { const now = getData(); const { [entry.id]: _, ...deleted } = now.deleted; replaceData({ ...now, deleted, journal: [...now.journal, { ...entry, u: Date.now() }].sort((a, b) => a.t - b.t) }) }) }
  return (
    <>
      <header><h1>Journal</h1><p className="quiet">Nobody else can see this. It stays on this device unless you decide to sync it, and even then we can't read it.</p></header>
      <div className="desk">
        <aside className="stack" aria-label="Entries"><button className="btn" onClick={() => go(null)}>Start a new page</button>
          {data.journal.length > 3 && <label className="row" style={{ flexWrap: 'nowrap', position: 'relative' }}><MagnifyingGlassIcon size={18} style={{ position: 'absolute', left: 14 }} /><span className="sr">Search entries</span><input className="input" style={{ paddingLeft: 40 }} type="search" placeholder="Search" value={find} onChange={e => setFind(e.target.value)} /></label>}
          <div className="entries">{list.map(e => <button key={e.id} className="entry" aria-current={e.id === open} onClick={() => go(e.id)}><span className="small quiet">{longDate(e.t)}</span><span className="strong">{e.body.trim().split('\n')[0] || 'Blank page'}</span></button>)}
            {!list.length && <p className="quiet small" style={{ padding: '4px 14px' }}>{find ? "Couldn't find anything with that." : 'Your pages will show up here.'}</p>}</div></aside>
        <section className="paper" aria-label="Editor"><NimDrawing className="peek" />
          <div className="row between"><span className="small quiet">{entry ? `${longDate(entry.t)}, ${time(entry.t)}` : longDate(Date.now())}</span><span className="small quiet" role="status">{state === 'typing' ? 'Saving…' : state === 'saved' ? 'Saved' : ''}</span></div>
          <div className="row between" style={{ alignItems: 'baseline' }}><h2 style={{ flex: 1, minWidth: 220 }}>{entry ? entry.prompt : prompt}</h2>{!entry && <button className="link" onClick={() => setPrompt(PROMPTS[(PROMPTS.indexOf(prompt) + 1) % PROMPTS.length])}>Ask me something else</button>}</div>
          <textarea aria-label="Journal entry" placeholder="Just start typing. It doesn't have to make sense." value={text} onChange={e => write(e.target.value)} />
          <div className="row between"><span className="small quiet">{text.trim() ? `${text.trim().split(/\s+/).length} words` : ''}</span>{entry && <button className="link" style={{ color: 'var(--alert)' }} onClick={remove}>Delete this page</button>}</div>
        </section>
      </div>
    </>
  )
}

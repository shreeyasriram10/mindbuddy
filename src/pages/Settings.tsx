import { useState } from 'react'
import { say, usePageTitle } from '../components/ui'
import { deleteAccount, signIn, signOut, syncNow, useCloud } from '../lib/cloud'
import { dayKey, merge, sanitize } from '../lib/data'
import { setMotion, useMotionOn } from '../lib/motion'
import { actions, getData, replaceData, useData } from '../lib/store'
import { theme, setTheme } from '../lib/theme'

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
function Account() {
  const c = useCloud(); const [mode, setMode] = useState<'login' | 'register'>('register'); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [leaving, setLeaving] = useState(false)
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f() } catch (e) { setError((e as Error).message) } finally { setBusy(false) } }
  if (!c.features?.accounts) return <section className="panel stack"><h2>Use it on your other devices</h2><p>{c.features ? "This isn't switched on yet, so everything stays on this device. If you want to move your stuff somewhere else, use the backup below." : "We can't reach the server right now. Don't worry, everything still works and saves on this device."}</p></section>
  if (c.email) return (
    <section className="panel stack"><h2>Synced as {c.email}</h2><p role="status">{c.sync === 'syncing' ? 'Syncing…' : c.sync === 'error' ? 'Not synced' : c.syncedAt ? `Last synced at ${new Date(c.syncedAt).toLocaleTimeString()}` : ''}</p>{c.error && <p className="notice bad">{c.error}</p>}{error && <p className="notice bad" role="alert">{error}</p>}
      <div className="row"><button className="btn" disabled={c.sync === 'syncing'} onClick={() => void syncNow()}>Sync now</button><button className="btn soft" disabled={busy} onClick={() => void run(async () => { await signOut(); say("Signed out. Your stuff is still on this device.") })}>Sign out</button><button className="link" style={{ color: 'var(--alert)' }} onClick={() => setLeaving(!leaving)}>Delete account</button></div>
      {leaving && <form className="stack notice bad" onSubmit={e => { e.preventDefault(); const pw = String(new FormData(e.currentTarget).get('password')); void run(async () => { await deleteAccount(pw); setLeaving(false); say('Account deleted, and the synced copy with it') }) }}><p>This deletes your account and the synced copy for good. Whatever's on this device stays put.</p><label className="field">Password<input className="input" name="password" type="password" autoComplete="current-password" required /></label><button className="btn danger" disabled={busy}>Delete account for good</button></form>}
    </section>)
  return (
    <section className="panel stack"><h2>Use it on your other devices</h2><p>Only if you want to. We lock everything on your device before it's sent, so we can't read a word of it. The catch: we can't reset your password either. If you forget it, the synced copy is gone for good.</p>{(error || c.error) && <p className="notice bad" role="alert">{error || c.error}</p>}
      <form className="stack" style={{ maxWidth: 420 }} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(async () => { await signIn(mode, String(f.get('email')), String(f.get('password'))); say("You're in, and everything's synced") }) }}>
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <label className="field">Password<input className="input" name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 12 : undefined} required /></label>{mode === 'register' && <p className="small quiet">At least 12 characters. A few random words you'll remember work great.</p>}
        <div className="row"><button className="btn" disabled={busy}>{busy ? 'One sec…' : mode === 'register' ? 'Create account' : 'Sign in'}</button><button type="button" className="link" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError('') }}>{mode === 'register' ? 'I already have an account' : 'I need an account'}</button></div></form></section>)
}
export default function Settings() {
  usePageTitle('Settings')
  const data = useData(); const motion = useMotionOn(); const [look, setLook] = useState(theme()); const [erase, setErase] = useState(false); const { email } = useCloud()
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(getData(), null, 2)], { type: 'application/json' })); a.download = `mindbuddy-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
  const restore = async (f?: File) => { if (!f) return; try { const raw = JSON.parse(await f.text()); if (raw?.version !== 2) throw 0; const before = getData().moods.length + getData().journal.length; replaceData(merge(getData(), sanitize(raw))); say(`Done! That brought in ${getData().moods.length + getData().journal.length - before} new entries`) } catch { say("That doesn't look like a MindBuddy backup.") } }
  return (
    <>
      <header><h1>Settings</h1></header>
      <section className="panel stack"><h2>How it looks</h2>
        <div className="row" role="group" aria-label="Theme">{(['light', 'dark'] as const).map(t => <button key={t} className="chip" aria-pressed={look === t} onClick={() => { setTheme(t); setLook(t) }}>{t === 'light' ? 'Light' : 'Dark'}</button>)}</div>
        <div className="row"><button className="chip" role="switch" aria-checked={motion} onClick={() => setMotion(!motion)}>{motion ? 'Animations are on' : 'Animations are off'}</button><p className="small quiet">Turn them off if moving things bother you, or to save some battery.</p></div></section>
      <Account />
      {data.thoughts.length > 0 && <section className="panel stack" style={{ gap: 4 }}><h2>Thoughts you saved</h2>{data.thoughts.map(t => <div className="habit" key={t.id} style={{ minHeight: 54 }}><span style={{ flex: 1 }}>{t.text}</span><button className="link" onClick={() => actions.toggleThought(t.text)}>Remove</button></div>)}</section>}
      <section className="panel stack"><h2>Your stuff</h2><p>On this device you have {count(data.moods.length, 'check-in')}, {data.journal.length === 1 ? '1 journal entry' : `${data.journal.length} journal entries`} and {count(data.sessions.length, 'session')}.</p>
        <div className="row"><button className="btn soft" onClick={download}>Download a backup</button><label className="btn soft" style={{ cursor: 'pointer' }}>Bring in a backup<input className="sr" type="file" accept="application/json,.json" onChange={e => { void restore(e.target.files?.[0]); e.target.value = '' }} /></label><button className="link" style={{ color: 'var(--alert)' }} onClick={() => setErase(!erase)}>Erase this device</button></div>
        <p className="small quiet">Anyone who opens that file can read it, so keep it somewhere private.</p>
        {erase && <div className="notice bad stack"><p>{email ? "Sign out first. Otherwise it'll all sync right back from your account." : "This wipes every check-in, habit and journal page from this browser. There's no undo."}</p><div className="row"><button className="btn danger" disabled={!!email} onClick={() => { actions.eraseDevice(); setErase(false); say('All gone. Fresh start.') }}>Yes, erase it all</button><button className="btn soft" onClick={() => setErase(false)}>No, keep it</button></div></div>}</section>
    </>
  )
}

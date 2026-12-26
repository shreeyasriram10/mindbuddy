import { useState } from 'react'
import { Link } from 'react-router'
import { PasswordField } from '../components/PasswordField'
import { askSignOut, say, usePageTitle } from '../components/ui'
import { newPasswordProblem, repeatProblem } from '../lib/account'
import { changePassword, deleteAccount, syncNow, useCloud } from '../lib/cloud'
import { dayKey, merge, sanitize } from '../lib/data'
import { setMotion, useMotionOn } from '../lib/motion'
import { actions, getData, replaceData, useData } from '../lib/store'
import { theme, setTheme } from '../lib/theme'

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
function Account() {
  const c = useCloud(); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [panel, setPanel] = useState<'password' | 'delete' | null>(null); const [pw, setPw] = useState({ now: '', next: '', again: '' }); const [tried, setTried] = useState(false)
  const show = (p: typeof panel) => { setPanel(panel === p ? null : p); setError(''); setTried(false); setPw({ now: '', next: '', again: '' }) }
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f(); show(panel) } catch (e) { setError((e as Error).message) } finally { setBusy(false) } }
  if (!c.email) return <section className="panel stack" id="account"><h2>Use it on your other devices</h2><p>{c.features?.accounts ? "Only if you want to. Make an account and your entries follow you around. We lock everything on your device before it's sent, so we can't read a word of it." : !c.checked ? 'One sec…' : c.features ? "Accounts aren't switched on yet, so everything stays on this device. If you want to move your stuff somewhere else, use the backup below." : "We can't reach the server right now. Don't worry, everything still works and saves on this device."}</p>
    {c.error && <p className="notice bad">{c.error}</p>}{c.features?.accounts && <div className="row"><Link className="btn" to="/signup">Create an account</Link><Link className="btn soft" to="/signin">Sign in</Link></div>}</section>
  const wrong = { now: pw.now ? '' : "We'll need your current password.", next: newPasswordProblem(pw.next, c.email), again: repeatProblem(pw.next, pw.again) }
  return (
    <section className="panel stack" id="account"><h2 style={{ overflowWrap: 'anywhere' }}>Synced as {c.email}</h2><p role="status">{c.sync === 'syncing' ? 'Syncing…' : c.sync === 'error' ? 'Not synced' : c.syncedAt ? `Last synced at ${new Date(c.syncedAt).toLocaleTimeString()}` : ''}</p>{c.error && <p className="notice bad">{c.error}</p>}
      <div className="row"><button className="btn" disabled={c.sync === 'syncing'} onClick={() => void syncNow()}>Sync now</button><button className="btn soft" onClick={askSignOut}>Sign out</button></div>
      <div className="row" style={{ gap: 22 }}><button className="link" aria-expanded={panel === 'password'} onClick={() => show('password')}>Change password</button><button className="link" style={{ color: 'var(--alert)' }} aria-expanded={panel === 'delete'} onClick={() => show('delete')}>Delete account</button></div>
      {panel === 'password' && <form className="stack narrow" noValidate onSubmit={e => { e.preventDefault(); setTried(true); if (wrong.now || wrong.next || wrong.again) return; void run(async () => { await changePassword(pw.now, pw.next); say('New password saved. Your other devices are signed out') }) }}>
        <PasswordField label="Current password" name="current" autoComplete="current-password" value={pw.now} onChange={now => setPw({ ...pw, now })} error={tried ? wrong.now : ''} />
        <PasswordField label="New password" name="next" autoComplete="new-password" value={pw.next} onChange={next => setPw({ ...pw, next })} error={tried ? wrong.next : ''} hint="At least 12 characters." />
        <PasswordField label="New password again" name="again" autoComplete="new-password" value={pw.again} onChange={again => setPw({ ...pw, again })} error={tried ? wrong.again : ''} />
        {error && <p className="notice bad" role="alert">{error}</p>}<p className="small quiet">We'll lock your entries again with the new one. Your other devices will need it to sign back in.</p><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button></form>}
      {panel === 'delete' && <form className="stack notice bad" noValidate onSubmit={e => { e.preventDefault(); setTried(true); if (wrong.now) return; void run(async () => { await deleteAccount(pw.now); say('Account deleted, and the synced copy with it') }) }}><p>This deletes your account and the synced copy for good. Whatever's on this device stays put.</p>
        <PasswordField label="Your password" name="current" autoComplete="current-password" value={pw.now} onChange={now => setPw({ ...pw, now })} error={tried ? wrong.now : ''} />{error && <p role="alert">{error}</p>}<button className="btn danger" disabled={busy}>{busy ? 'Deleting…' : 'Delete account for good'}</button></form>}
    </section>)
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
      <p className="small quiet"><Link to="/sources">Where our advice comes from</Link>, <Link to="/privacy">privacy</Link> and <Link to="/terms">terms</Link></p>
    </>
  )
}

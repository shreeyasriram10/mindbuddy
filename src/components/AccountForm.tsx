import { useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { emailProblem, newPasswordProblem, repeatProblem } from '../lib/account'
import { deviceHasSomeoneElse, signIn, useCloud } from '../lib/cloud'
import { PasswordField } from './PasswordField'

type Props = { isNew: boolean; onDone: () => void; /** How far along the form is, 0 to 1. */ onProgress?: (p: number) => void; /** True while a hidden password is being typed. */ onSecret?: (typing: boolean) => void }
type Name = 'email' | 'password' | 'again'

export function AccountForm({ isNew, onDone, onProgress, onSecret }: Props) {
  const cloud = useCloud(); const id = useId(); const form = useRef<HTMLFormElement>(null)
  const [v, setV] = useState({ email: '', password: '', again: '' }); const [left, setLeft] = useState<Partial<Record<Name, boolean>>>({}); const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [mixed, setMixed] = useState(false)
  const check = (x: typeof v): Record<Name, string> => ({ email: emailProblem(x.email), password: isNew ? newPasswordProblem(x.password, x.email) : x.password ? '' : "We'll need your password too.", again: isNew ? repeatProblem(x.password, x.again) : '' })
  const wrong = check(v); const see = (n: Name) => (left[n] ? wrong[n] : '')
  const set = (n: Name) => (value: string) => {
    const next = { ...v, [n]: value }; setV(next); setError(''); setMixed(false)
    const w = check(next); const need: Name[] = isNew ? ['email', 'password', 'again'] : ['email', 'password']; onProgress?.(need.filter(k => !w[k]).length / need.length)
  }
  const blur = (n: Name) => () => { onSecret?.(false); if (v[n]) setLeft(l => ({ ...l, [n]: true })) }

  const send = async (fresh?: boolean) => {
    if (busy) return
    setLeft({ email: true, password: true, again: true })
    const first = (['email', 'password', 'again'] as const).find(n => wrong[n])
    if (first) { form.current?.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus(); return }
    if (fresh === undefined && deviceHasSomeoneElse(v.email)) { setMixed(true); return }
    setBusy(true); setError(''); setMixed(false)
    try { await signIn(isNew ? 'register' : 'login', v.email, v.password, fresh); onDone() } catch (x) { setError((x as Error).message); setBusy(false) }
  }
  return (
    <form ref={form} className="stack" noValidate onSubmit={e => { e.preventDefault(); void send() }}>
      {(error || cloud.error) && <p className="notice bad" role="alert">{error || cloud.error}</p>}
      <div className="field"><label htmlFor={id}>Email</label><input id={id} className="input" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={v.email} onChange={e => set('email')(e.target.value)} onBlur={blur('email')} aria-invalid={!!see('email')} aria-describedby={see('email') ? `${id}-note` : undefined} />
        {see('email') && <p id={`${id}-note`} className="small wrong">{see('email')}</p>}</div>
      <PasswordField label="Password" name="password" autoComplete={isNew ? 'new-password' : 'current-password'} value={v.password} onChange={set('password')} onFocus={() => onSecret?.(!shown)} onBlur={blur('password')} onShow={s => { setShown(s); onSecret?.(false) }} error={see('password')} hint={isNew ? 'At least 12 characters. A few random words work great.' : undefined} />
      {isNew && <PasswordField label="Same password again" name="again" autoComplete="new-password" value={v.again} onChange={set('again')} onFocus={() => onSecret?.(true)} onBlur={blur('again')} error={see('again')} />}
      {isNew && <p className="notice small"><b>We can't reset this password for you.</b> It's the key that locks your entries, and only you have it, so save it somewhere safe. <Link to="/privacy">How it works</Link></p>}
      {mixed ? <div className="notice stack" role="alert"><p><b>This device has someone else's entries on it.</b> They came from a different account. What should we do with them?</p>
        <button type="button" className="btn" disabled={busy} onClick={() => void send(true)}>Clear them and use only mine</button><button type="button" className="btn soft" disabled={busy} onClick={() => void send(false)}>They're mine too, add them</button><p className="small">Clearing only affects this device. Anything they hadn't synced will be gone.</p></div>
        : <button className="btn tall" disabled={busy} aria-busy={busy}>{busy ? <><i className="spin" aria-hidden="true" />{isNew ? 'Making your account…' : 'Signing you in…'}</> : isNew ? 'Create account' : 'Sign in'}</button>}
    </form>
  )
}

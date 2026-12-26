import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { useId, useState, type ReactNode } from 'react'

type Props = { label: string; name: string; value: string; onChange: (v: string) => void; onBlur?: () => void; onFocus?: () => void; autoComplete: 'current-password' | 'new-password'; error?: string; hint?: ReactNode; onShow?: (shown: boolean) => void }
export function PasswordField({ label, name, value, onChange, onBlur, onFocus, autoComplete, error, hint, onShow }: Props) {
  const id = useId(); const [show, setShow] = useState(false)
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      <div className="with-eye"><input id={id} className="input" name={name} type={show ? 'text' : 'password'} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur} onFocus={onFocus} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} />
        <button type="button" className="icon-btn" aria-pressed={show} aria-label={`Show ${label.toLowerCase()}`} onClick={() => { setShow(!show); onShow?.(!show) }}>{show ? <EyeSlashIcon size={20} /> : <EyeIcon size={20} />}</button></div>
      {(error || hint) && <p id={`${id}-note`} className={error ? 'small wrong' : 'small quiet'}>{error || hint}</p>}</div>
  )
}

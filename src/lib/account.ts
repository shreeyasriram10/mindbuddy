/** Checks shared by the account forms. Each returns a message, or an empty string when all is well. */
export const emailProblem = (v: string) => {
  const e = v.trim()
  if (!e) return "We'll need your email."
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? '' : "That doesn't look like a full email. Something like you@example.com."
}
export const MIN_PASSWORD = 12
export const newPasswordProblem = (v: string, email = '') => {
  if (!v) return 'Pick a password first.'
  if (v.length < MIN_PASSWORD) { const n = MIN_PASSWORD - v.length; return `${n} more ${n === 1 ? 'character' : 'characters'} to go.` }
  if (new Set(v.toLowerCase()).size < 5) return "That one's too easy to guess. Try a few random words."
  const e = email.trim().toLowerCase()
  if (e && (v.toLowerCase() === e || v.toLowerCase() === e.split('@')[0])) return "Don't use your email as your password."
  return ''
}
export const repeatProblem = (v: string, again: string) => (!again ? 'Type it once more, just to be sure.' : v === again ? '' : "Those two don't match yet.")

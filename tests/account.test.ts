import { describe, expect, it } from 'vitest'
import { emailProblem, newPasswordProblem, repeatProblem } from '../src/lib/account'

describe('account form checks', () => {
  it('spots emails that cannot work', () => {
    for (const bad of ['', 'asha', 'asha@', 'asha@home', 'a b@x.co']) expect(emailProblem(bad)).not.toBe('')
    expect(emailProblem(' Asha@example.com ')).toBe('')
  })
  it('counts down, and refuses passwords that are easy to guess', () => {
    expect(newPasswordProblem('elevenchars')).toBe('1 more character to go.')
    for (const bad of ['', 'aaaaaaaaaaaaaa', 'shreeya.test@x.co']) expect(newPasswordProblem(bad, 'Shreeya.Test@x.co')).not.toBe('')
    expect(newPasswordProblem('four quiet clouds drift', 'a@x.co')).toBe('')
  })
  it('needs the same password twice', () => { expect(repeatProblem('one', 'two')).not.toBe(''); expect(repeatProblem('one', '')).not.toBe(''); expect(repeatProblem('one', 'one')).toBe('') })
})

import { expect, it } from 'vitest'
import { deriveKeys, open, seal } from '../src/lib/crypto'
it('locks and unlocks entries, and only with the right password', async () => {
  const a = await deriveKeys('Me@Example.com ', 'correct horse battery', 1000)
  const same = await deriveKeys('me@example.com', 'correct horse battery', 1000)
  const other = await deriveKeys('me@example.com', 'wrong password here', 1000)
  const box = await seal(a.vaultKey, { note: 'नमस्ते private' })
  expect(box).not.toContain('private')
  expect(await open(same.vaultKey, box)).toEqual({ note: 'नमस्ते private' })
  await expect(open(other.vaultKey, box)).rejects.toThrow()
  expect(same.authKey).toBe(a.authKey); expect(other.authKey).not.toBe(a.authKey)
  await expect(crypto.subtle.exportKey('raw', a.vaultKey)).rejects.toThrow()
})

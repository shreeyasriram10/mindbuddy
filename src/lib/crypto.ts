/**
 * One password gives two unrelated keys. The sign-in key goes to the server, which stores only
 * a salted hash of it. The vault key never leaves this device, so the server cannot read entries.
 */
const enc = new TextEncoder()
export const PBKDF2_ROUNDS = 600_000
export const normalizeEmail = (e: string) => e.trim().toLowerCase()
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s) }
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

export async function deriveKeys(email: string, password: string, rounds = PBKDF2_ROUNDS) {
  const salt = await crypto.subtle.digest('SHA-256', enc.encode(`mindbuddy/v1:${normalizeEmail(email)}`))
  const base = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits'])
  const master = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, 256)
  const hk = await crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveBits', 'deriveKey'])
  const info = (label: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: enc.encode(label) })
  const auth = await crypto.subtle.deriveBits(info('sign-in'), hk, 256)
  const vaultKey = await crypto.subtle.deriveKey(info('vault'), hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return { authKey: b64(new Uint8Array(auth)), vaultKey }
}
export async function seal(key: CryptoKey, value: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)))
  return `${b64(iv)}.${b64(new Uint8Array(ct))}`
}
export async function open(key: CryptoKey, box: string): Promise<unknown> {
  const [iv, ct] = box.split('.')
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct))))
}

/* The vault key is kept in IndexedDB as a non-extractable CryptoKey. */
const idb = <T,>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  const req = indexedDB.open('mindbuddy', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('keys')
  req.onerror = () => reject(req.error)
  req.onsuccess = () => { const r = run(req.result.transaction('keys', mode).objectStore('keys')); r.onsuccess = () => { resolve(r.result); req.result.close() }; r.onerror = () => reject(r.error) }
})
export const keepKey = (k: CryptoKey) => idb('readwrite', s => s.put(k, 'vault'))
export const loadKey = () => idb<CryptoKey | undefined>('readonly', s => s.get('vault'))
export const dropKey = () => idb('readwrite', s => s.delete('vault'))

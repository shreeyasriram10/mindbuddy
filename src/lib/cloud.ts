import { useSyncExternalStore } from 'react'
import { deriveKeys, dropKey, keepKey, loadKey, normalizeEmail, open, seal } from './crypto'
import { merge, sanitize } from './data'
import { getData, onChange, replaceData } from './store'

type Cloud = {
  /** What this deployment has set up. Null while unknown or offline. */
  features: { accounts: boolean; companion: boolean; contact: boolean } | null
  email: string | null
  sync: 'off' | 'syncing' | 'synced' | 'error'
  syncedAt: number | null
  error: string | null
}
let state: Cloud = { features: null, email: null, sync: 'off', syncedAt: null, error: null }
const listeners = new Set<() => void>()
const set = (p: Partial<Cloud>) => { state = { ...state, ...p }; listeners.forEach(l => l()) }
export const useCloud = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => state)

export class ApiError extends Error { constructor(public status: number, message: string) { super(message) } }
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch { throw new ApiError(0, 'No connection. Check your internet and try again.') }
  const json = await res.json().catch(() => null) as { error?: string } | null
  if (!res.ok || !json) throw new ApiError(res.status, json?.error ?? 'The server did not answer properly. Try again in a minute.')
  return json as T
}

let key: CryptoKey | null = null
let version = 0
let applying = false
let running: Promise<void> | null = null
let again = false
let timer: ReturnType<typeof setTimeout> | undefined

async function round(): Promise<void> {
  if (!key) return
  for (let attempt = 0; attempt < 4; attempt++) {
    const remote = await api<{ version: number; box: string | null }>('vault')
    version = remote.version
    if (remote.box) {
      const merged = merge(getData(), sanitize(await open(key, remote.box)))
      applying = true; replaceData(merged); applying = false
    }
    try {
      const saved = await api<{ version: number }>('vault', 'PUT', { version, box: await seal(key, getData()) })
      version = saved.version
      return
    } catch (e) { if (!(e instanceof ApiError && e.status === 409)) throw e }
  }
  throw new Error('Another device keeps changing your entries. Try again in a minute.')
}
export function syncNow(): Promise<void> {
  if (!key || !state.email) return Promise.resolve()
  if (running) { again = true; return running }
  set({ sync: 'syncing', error: null })
  running = round().then(() => set({ sync: 'synced', syncedAt: Date.now() }), (e: Error) => {
    if (e instanceof ApiError && e.status === 401) { key = null; set({ email: null, sync: 'off', error: 'You were signed out. Sign in again to keep syncing.' }) }
    else set({ sync: 'error', error: e.name === 'OperationError' ? 'Your synced entries could not be unlocked on this device. Sign out and sign in again.' : e.message })
  }).finally(() => { running = null; if (again) { again = false; void syncNow() } })
  return running
}
onChange(() => { if (applying || !key) return; clearTimeout(timer); timer = setTimeout(() => void syncNow(), 1500) })

export async function startCloud() {
  try {
    const features = await api<NonNullable<Cloud['features']>>('health')
    set({ features })
    if (!features.accounts) return
    const me = await api<{ email: string | null }>('auth/me')
    if (!me.email) return
    key = (await loadKey().catch(() => undefined)) ?? null
    if (!key) { set({ error: 'Sign in again on this device to unlock your entries.' }); return }
    set({ email: me.email }); void syncNow()
  } catch { set({ features: null }) }
}
export async function signIn(mode: 'login' | 'register', email: string, password: string) {
  const keys = await deriveKeys(email, password)
  const me = await api<{ email: string }>(`auth/${mode}`, 'POST', { email: normalizeEmail(email), authKey: keys.authKey })
  key = keys.vaultKey; await keepKey(key).catch(() => undefined)
  set({ email: me.email, error: null }); await syncNow()
}
export async function signOut() {
  await api('auth/logout', 'POST', {})
  key = null; clearTimeout(timer); await dropKey().catch(() => undefined)
  set({ email: null, sync: 'off', syncedAt: null, error: null })
}
export async function deleteAccount(password: string) {
  if (!state.email) return
  const { authKey } = await deriveKeys(state.email, password)
  await api('auth/delete', 'POST', { authKey })
  key = null; await dropKey().catch(() => undefined)
  set({ email: null, sync: 'off', syncedAt: null, error: null })
}

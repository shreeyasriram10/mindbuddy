import { useSyncExternalStore } from 'react'
import { deriveKeys, dropKey, keepKey, loadKey, normalizeEmail, open, seal } from './crypto'
import { merge, sanitize } from './data'
import { actions, getData, onChange, replaceData } from './store'

type Cloud = {
  /** What this deployment has set up. Null while unknown or offline. */
  features: { accounts: boolean; companion: boolean; contact: boolean } | null
  /** False until we have asked the server what is available. */
  checked: boolean
  email: string | null
  sync: 'off' | 'syncing' | 'synced' | 'error'
  syncedAt: number | null
  error: string | null
}
let state: Cloud = { features: null, checked: false, email: null, sync: 'off', syncedAt: null, error: null }
const listeners = new Set<() => void>()
const set = (p: Partial<Cloud>) => { state = { ...state, ...p }; listeners.forEach(l => l()) }
export const useCloud = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => state)

export class ApiError extends Error { constructor(public status: number, message: string) { super(message) } }
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, { method, signal: AbortSignal.timeout(30_000), credentials: 'same-origin', headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch (e) { throw new ApiError(0, (e as Error).name === 'TimeoutError' ? "That's taking too long. Try again in a minute." : "You seem to be offline. Check your internet and try again.") }
  const json = await res.json().catch(() => null) as { error?: string } | null
  if (!res.ok || !json) throw new ApiError(res.status, json?.error ?? "The server didn't answer. Try again in a minute.")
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
  throw new Error("Your other device is busy saving. Try again in a minute.")
}
export function syncNow(): Promise<void> {
  if (!key || !state.email) return Promise.resolve()
  if (running) { again = true; return running }
  set({ sync: 'syncing', error: null })
  running = round().then(() => set({ sync: 'synced', syncedAt: Date.now() }), (e: Error) => {
    if (e instanceof ApiError && e.status === 401) { key = null; set({ email: null, sync: 'off', error: "You've been signed out. Sign in again to keep syncing." }) }
    else set({ sync: 'error', error: e.name === 'OperationError' ? "We couldn't unlock your synced entries here. Sign out, then sign in again." : e.message })
  }).finally(() => { running = null; if (again) { again = false; void syncNow() } })
  return running
}
const OWNER = 'mb_owner'
const owner = { get: () => { try { return localStorage.getItem(OWNER) } catch { return null } }, set: (e: string | null) => { try { if (e) localStorage.setItem(OWNER, e); else localStorage.removeItem(OWNER) } catch { /* only used for a warning */ } } }
/** True when this device still holds entries synced by a different account, so two diaries are never mixed by accident. */
export function deviceHasSomeoneElse(email: string) {
  const d = getData(); const was = owner.get()
  return !!was && was !== normalizeEmail(email) && d.moods.length + d.journal.length + d.sessions.length + d.thoughts.length > 0
}
onChange(() => { if (applying || !key) return; clearTimeout(timer); timer = setTimeout(() => void syncNow(), 1500) })

export async function startCloud() {
  try {
    const features = await api<NonNullable<Cloud['features']>>('health')
    set({ features })
    if (!features.accounts) return
    const me = await api<{ email: string | null }>('auth/me')
    key = (await loadKey().catch(() => undefined)) ?? null
    if (!me.email) { if (key) { key = null; void dropKey().catch(() => undefined); set({ error: "You've been signed out. Sign in again to keep syncing." }) } return }
    if (!key) { set({ error: "Sign in again to unlock your entries on this device." }); return }
    set({ email: me.email }); void syncNow()
  } catch { set({ features: null }) } finally { set({ checked: true }) }
}
export async function signIn(mode: 'login' | 'register', email: string, password: string, fresh = false) {
  const keys = await deriveKeys(email, password)
  const me = await api<{ email: string }>(`auth/${mode}`, 'POST', { email: normalizeEmail(email), authKey: keys.authKey })
  if (fresh) actions.eraseDevice()
  owner.set(me.email)
  key = keys.vaultKey; await keepKey(key).catch(() => undefined)
  set({ email: me.email, error: null }); await syncNow()
}
/** With `clear`, this device is emptied too, but only once the latest entries are safely synced. */
export async function signOut(clear = false) {
  if (clear) { await syncNow(); if (state.sync !== 'synced') throw new Error("We couldn't sync your latest entries, so we haven't cleared anything. Try again when you're back online.") }
  await api('auth/logout', 'POST', {})
  key = null; clearTimeout(timer); await dropKey().catch(() => undefined)
  set({ email: null, sync: 'off', syncedAt: null, error: null })
  if (clear) { actions.eraseDevice(); owner.set(null) }
}
/** Locks the synced copy again with a key from the new password, and signs out every other device. */
export async function changePassword(current: string, next: string) {
  if (!state.email || !key) throw new Error("Sign in again first.")
  while (running) await running
  const email = state.email; const [was, will] = [await deriveKeys(email, current), await deriveKeys(email, next)]; const oldKey = key
  const work = async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await api<{ version: number; box: string | null }>('vault')
      if (remote.box) { const merged = merge(getData(), sanitize(await open(oldKey, remote.box))); applying = true; replaceData(merged); applying = false }
      try {
        const saved = await api<{ version: number }>('auth/password', 'POST', { authKey: was.authKey, newAuthKey: will.authKey, version: remote.version, box: await seal(will.vaultKey, getData()) })
        version = saved.version; key = will.vaultKey; await keepKey(key).catch(() => undefined); set({ sync: 'synced', syncedAt: Date.now(), error: null }); return
      } catch (e) { if (!(e instanceof ApiError && e.status === 409)) throw e }
    }
    throw new Error("Your other device is busy saving. Try again in a minute.")
  }
  const job = work(); running = job.catch(() => undefined).finally(() => { running = null; if (again) { again = false; void syncNow() } })
  await job
}
export async function deleteAccount(password: string) {
  if (!state.email) return
  const { authKey } = await deriveKeys(state.email, password)
  await api('auth/delete', 'POST', { authKey })
  key = null; await dropKey().catch(() => undefined)
  set({ email: null, sync: 'off', syncedAt: null, error: null })
  owner.set(null)
}

/** Catch up when the internet comes back, or when someone returns to a tab they left open. */
if (typeof window !== 'undefined') {
  const catchUp = () => { if (key) void syncNow(); else if (!state.features) void startCloud() }
  addEventListener('online', catchUp)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && key && Date.now() - (state.syncedAt ?? 0) > 60_000) catchUp() })
}

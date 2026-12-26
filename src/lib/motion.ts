import { useSyncExternalStore } from 'react'

const KEY = 'mb_motion'
const media = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
const listeners = new Set<() => void>()
const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
let choice = read()
const notify = () => listeners.forEach(l => l())
media?.addEventListener('change', notify)

/** The person's own choice wins; otherwise the system setting decides. */
export const motionOn = () => (choice ? choice === 'on' : !media?.matches)
export const setMotion = (on: boolean) => { choice = on ? 'on' : 'off'; try { localStorage.setItem(KEY, choice) } catch { /* still applies to this visit */ } notify() }
export const useMotionOn = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, motionOn, () => false)

import { useSyncExternalStore } from 'react'
import { dayKey, emptyData, markKey, migrateV1, sanitize } from './data'
import type { Data, Mood, Session } from './types'

const KEY = 'mb_data_v2'
const listeners = new Set<() => void>()
let failed = false

function load(): Data {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return sanitize(JSON.parse(saved))
    return migrateV1(localStorage.getItem('mb_moods'), localStorage.getItem('mb_goals'))
  } catch { return emptyData() }
}
let data = load()

function commit(next: Data) {
  data = next
  try { localStorage.setItem(KEY, JSON.stringify(data)); failed = false } catch { failed = true }
  listeners.forEach(l => l())
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
if (typeof window !== 'undefined') window.addEventListener('storage', e => {
  if (e.key === KEY && e.newValue) { try { data = sanitize(JSON.parse(e.newValue)); listeners.forEach(l => l()) } catch { /* ignore a broken write from another tab */ } }
})

export const getData = () => data
export const replaceData = commit
export const onChange = subscribe
export const useData = () => useSyncExternalStore(subscribe, getData)
/** True when the browser refused to save (private mode or full storage). */
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => failed)

const id = () => crypto.randomUUID()
const without = <T extends { id: string }>(list: T[], gone: string) => list.filter(r => r.id !== gone)
const forget = (gone: string) => ({ ...data.deleted, [gone]: Date.now() })

export const actions = {
  addMood(m: Mood) { const t = Date.now(); const e = { id: id(), m, t, u: t }; commit({ ...data, moods: [...data.moods, e] }); return e.id },
  editMood(target: string, patch: { note?: string; tags?: string[] }) {
    commit({ ...data, moods: data.moods.map(e => (e.id === target ? { ...e, ...patch, u: Date.now() } : e)) })
  },
  removeMood(target: string) { commit({ ...data, moods: without(data.moods, target), deleted: forget(target) }) },

  toggleHabit(habit: string, day = dayKey()) {
    const k = markKey(day, habit)
    commit({ ...data, marks: { ...data.marks, [k]: { done: !data.marks[k]?.done, u: Date.now() } } })
  },
  addHabit(name: string) { commit({ ...data, habits: [...data.habits, { id: id(), name: name.trim().slice(0, 80), order: Math.max(0, ...data.habits.map(h => h.order)) + 1, u: Date.now() }] }) },
  removeHabit(target: string) { commit({ ...data, habits: without(data.habits, target), deleted: forget(target) }) },

  saveJournal(target: string | null, body: string, prompt?: string) {
    const u = Date.now()
    if (target) { commit({ ...data, journal: data.journal.map(e => (e.id === target ? { ...e, body, u } : e)) }); return target }
    const e = { id: id(), t: u, u, body, ...(prompt ? { prompt } : {}) }
    commit({ ...data, journal: [...data.journal, e] }); return e.id
  },
  removeJournal(target: string) { commit({ ...data, journal: without(data.journal, target), deleted: forget(target) }) },

  addSession(s: Pick<Session, 'kind' | 'name' | 'seconds'>) {
    const t = Date.now(); const marks = { ...data.marks }
    if (s.kind === 'meditate' && data.habits.some(h => h.id === 'meditate')) marks[markKey(dayKey(), 'meditate')] = { done: true, u: t }
    commit({ ...data, marks, sessions: [...data.sessions, { ...s, id: id(), t, u: t }] })
  },
  toggleThought(text: string) {
    const found = data.thoughts.find(x => x.text === text)
    commit(found
      ? { ...data, thoughts: without(data.thoughts, found.id), deleted: forget(found.id) }
      : { ...data, thoughts: [...data.thoughts, { id: id(), text, u: Date.now() }] })
  },
  /** Erases this device, including the v1 keys, so old entries do not come back. */
  eraseDevice() {
    for (const k of [KEY, 'mb_moods', 'mb_goals']) localStorage.removeItem(k)
    commit(emptyData())
  },
}

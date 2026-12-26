import { MOODS, type Data, type Habit, type HabitMark, type Mood } from './types'

export const DEFAULT_HABITS: [string, string][] = [
  ['water', 'Drink water'], ['exercise', 'Exercise'], ['meditate', 'Meditate'], ['sleep', 'Sleep 8 hours'],
]
/** Same weights as MindBuddy v1. */
export const MOOD_VALUE: Record<Mood, number> = { happy: 1, good: 0.8, neutral: 0.6, sad: 0.3, stressed: 0.2 }

export const dayKey = (t: number | Date = Date.now()) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const addDays = (t: number | Date, n: number) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d }
export const markKey = (day: string, habit: string) => `${day}|${habit}`
export const isMood = (x: unknown): x is Mood => MOODS.includes(x as Mood)

export function emptyData(): Data {
  return {
    version: 2, moods: [], marks: {}, journal: [], sessions: [], thoughts: [], deleted: {},
    habits: DEFAULT_HABITS.map(([id, name], order) => ({ id, name, order, u: 0 })),
  }
}

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {})
const list = (x: unknown) => (Array.isArray(x) ? x.map(obj) : [])
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const str = (x: unknown): x is string => typeof x === 'string'

/** Checks untrusted data (old storage, an imported file, a synced copy) and keeps only valid records. */
export function sanitize(input: unknown): Data {
  const src = obj(input)
  const base = emptyData()
  const u = (r: Record<string, unknown>, fallback = 0) => (num(r.u) ? r.u : num(r.t) ? r.t : fallback)
  return {
    version: 2,
    moods: list(src.moods).filter(r => str(r.id) && isMood(r.m) && num(r.t)).map(r => ({
      id: r.id as string, m: r.m as Mood, t: r.t as number, u: u(r),
      ...(str(r.note) && r.note ? { note: r.note.slice(0, 2000) } : {}),
      ...(Array.isArray(r.tags) && r.tags.length ? { tags: r.tags.filter(str).slice(0, 12) } : {}),
    })),
    habits: Array.isArray(src.habits)
      ? list(src.habits).filter(r => str(r.id) && str(r.name)).map((r, i) => ({ id: r.id as string, name: (r.name as string).slice(0, 80), order: num(r.order) ? r.order : i, u: u(r) }))
      : base.habits,
    marks: Object.fromEntries(Object.entries(obj(src.marks)).filter(([k, v]) => /^\d{4}-\d\d-\d\d\|.+/.test(k) && typeof obj(v).done === 'boolean')
      .map(([k, v]) => [k, { done: obj(v).done as boolean, u: u(obj(v)) }])),
    journal: list(src.journal).filter(r => str(r.id) && num(r.t) && str(r.body)).map(r => ({
      id: r.id as string, t: r.t as number, u: u(r), body: r.body as string, ...(str(r.prompt) ? { prompt: r.prompt } : {}),
    })),
    sessions: list(src.sessions).filter(r => str(r.id) && num(r.t) && num(r.seconds) && (r.kind === 'breathe' || r.kind === 'meditate')).map(r => ({
      id: r.id as string, t: r.t as number, u: u(r), kind: r.kind as 'breathe' | 'meditate', name: str(r.name) ? r.name : '', seconds: r.seconds as number,
    })),
    thoughts: list(src.thoughts).filter(r => str(r.id) && str(r.text)).map(r => ({ id: r.id as string, text: r.text as string, u: u(r) })),
    deleted: Object.fromEntries(Object.entries(obj(src.deleted)).filter((e): e is [string, number] => num(e[1]))),
  }
}

/**
 * Brings MindBuddy v1 data forward. v1 kept moods in `mb_moods` as {m,t} and goals in
 * `mb_goals` as {water:true}. Those keys are only read, never changed or removed.
 */
export function migrateV1(moodsJson: string | null, goalsJson: string | null, now = Date.now()): Data {
  const data = emptyData()
  const parse = (s: string | null) => { try { return s ? JSON.parse(s) : null } catch { return null } }
  data.moods = list(parse(moodsJson)).filter(r => isMood(r.m) && num(r.t)).map((r, i) => ({
    id: `v1-${r.t}-${i}`, m: r.m as Mood, t: r.t as number, u: r.t as number,
  }))
  for (const [goal, done] of Object.entries(obj(parse(goalsJson)))) {
    if (done === true && data.habits.some(h => h.id === goal)) data.marks[markKey(dayKey(now), goal)] = { done: true, u: now }
  }
  return data
}

type Rec = { id: string; u: number }
function mergeList<T extends Rec>(a: T[], b: T[], deleted: Record<string, number>): T[] {
  const out = new Map<string, T>()
  for (const r of [...a, ...b]) { const seen = out.get(r.id); if (!seen || r.u > seen.u) out.set(r.id, r) }
  return [...out.values()].filter(r => !(deleted[r.id] >= r.u))
}

/** Merges two copies. Order does not matter and repeating it changes nothing. */
export function merge(a: Data, b: Data): Data {
  const deleted: Record<string, number> = { ...a.deleted }
  for (const [id, t] of Object.entries(b.deleted)) deleted[id] = Math.max(deleted[id] ?? 0, t)
  const marks: Record<string, HabitMark> = { ...a.marks }
  for (const [k, m] of Object.entries(b.marks)) if (!marks[k] || m.u > marks[k].u) marks[k] = m
  const byTime = (x: { t: number; id: string }, y: { t: number; id: string }) => x.t - y.t || (x.id < y.id ? -1 : 1)
  return {
    version: 2, deleted, marks,
    moods: mergeList(a.moods, b.moods, deleted).sort(byTime),
    journal: mergeList(a.journal, b.journal, deleted).sort(byTime),
    sessions: mergeList(a.sessions, b.sessions, deleted).sort(byTime),
    habits: mergeList<Habit>(a.habits, b.habits, deleted).sort((x, y) => x.order - y.order || (x.id < y.id ? -1 : 1)),
    thoughts: mergeList(a.thoughts, b.thoughts, deleted).sort((x, y) => x.u - y.u || (x.id < y.id ? -1 : 1)),
  }
}

/* ---------- numbers shown in the app ---------- */

export const doneOn = (d: Data, day: string) => d.habits.filter(h => d.marks[markKey(day, h.id)]?.done)

/** 40% today's habits, 60% average of the last five moods. Null until there is a mood to use. */
export function wellnessScore(d: Data, now = Date.now()): number | null {
  const recent = [...d.moods].sort((a, b) => a.t - b.t).slice(-5)
  if (!recent.length) return null
  const mood = recent.reduce((s, e) => s + MOOD_VALUE[e.m], 0) / recent.length
  if (!d.habits.length) return Math.round(mood * 100)
  return Math.round((doneOn(d, dayKey(now)).length / d.habits.length) * 40 + mood * 60)
}

/** Days in a row up to today. A day still in progress does not break the streak. */
export function habitStreak(d: Data, habit: string, now = Date.now()): number {
  const done = (n: number) => !!d.marks[markKey(dayKey(addDays(now, -n)), habit)]?.done
  let n = done(0) ? 0 : 1
  const start = n
  while (done(n)) n++
  return n - start
}

export type DayPoint = { day: string; date: Date; count: number; avg: number | null; mood: Mood | null }
export const nearestMood = (v: number): Mood => MOODS.reduce((best, m) => (Math.abs(MOOD_VALUE[m] - v) < Math.abs(MOOD_VALUE[best] - v) ? m : best))
export function daily(d: Data, days: number, now = Date.now()): DayPoint[] {
  const by = new Map<string, number[]>()
  for (const e of d.moods) { const k = dayKey(e.t); by.set(k, [...(by.get(k) ?? []), MOOD_VALUE[e.m]]) }
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(now, i - days + 1); const day = dayKey(date); const v = by.get(day) ?? []
    const avg = v.length ? v.reduce((s, x) => s + x, 0) / v.length : null
    return { day, date, count: v.length, avg, mood: avg === null ? null : nearestMood(avg) }
  })
}
export function distribution(d: Data, since = 0) {
  const inRange = d.moods.filter(e => e.t >= since)
  return MOODS.map(m => { const count = inRange.filter(e => e.m === m).length; return { mood: m, count, share: inRange.length ? count / inRange.length : 0 } })
}

/** Compares mood on days a habit was done with other days. Needs 4 days on each side. */
export function habitEffects(d: Data, now = Date.now()) {
  const days = daily(d, 90, now).filter(p => p.avg !== null)
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length
  return d.habits.flatMap(h => {
    const on: number[] = []; const off: number[] = []
    for (const p of days) (d.marks[markKey(p.day, h.id)]?.done ? on : off).push(p.avg!)
    return on.length >= 4 && off.length >= 4 ? [{ habit: h.name, with: mean(on), without: mean(off), days: on.length + off.length }] : []
  }).sort((a, b) => Math.abs(b.with - b.without) - Math.abs(a.with - a.without))
}

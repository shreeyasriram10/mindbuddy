import { describe, expect, it } from 'vitest'
import { daily, dayKey, distribution, emptyData, habitEffects, habitStreak, markKey, merge, migrateV1, sanitize, wellnessScore } from '../src/lib/data'
import type { Data, Mood } from '../src/lib/types'

const now = new Date(2026, 11, 26, 15).getTime()
const DAY = 86_400_000
const mood = (m: Mood, t: number, id = `${m}${t}`) => ({ id, m, t, u: t })
const withMoods = (...ms: Mood[]): Data => ({ ...emptyData(), moods: ms.map((m, i) => mood(m, now - (ms.length - i) * 1000)) })

describe('bringing v1 data forward', () => {
  it('keeps every mood and today\'s ticked goals', () => {
    const d = migrateV1(JSON.stringify([{ m: 'happy', t: now - DAY }, { m: 'sad', t: now }]), JSON.stringify({ water: true, sleep: false }), now)
    expect(d.moods.map(e => e.m)).toEqual(['happy', 'sad'])
    expect(d.marks[markKey(dayKey(now), 'water')].done).toBe(true)
    expect(d.marks[markKey(dayKey(now), 'sleep')]).toBeUndefined()
  })
  it('survives broken or missing storage', () => {
    expect(migrateV1('{oops', null).moods).toEqual([])
    expect(migrateV1(JSON.stringify([{ m: 'angry', t: 1 }, null, 5]), '[]').moods).toEqual([])
  })
})

describe('score', () => {
  it('has no made-up starting value', () => expect(wellnessScore(emptyData(), now)).toBeNull())
  it('uses the v1 weights: 40 for habits, 60 for moods', () => {
    const d = withMoods('happy', 'happy')
    expect(wellnessScore(d, now)).toBe(60)
    for (const h of d.habits) d.marks[markKey(dayKey(now), h.id)] = { done: true, u: 1 }
    expect(wellnessScore(d, now)).toBe(100)
  })
  it('looks at the last five moods only', () => {
    expect(wellnessScore(withMoods('sad', 'sad', 'happy', 'happy', 'happy', 'happy', 'happy'), now)).toBe(60)
  })
  it('ignores yesterday\'s habits, so goals reset each day', () => {
    const d = withMoods('happy'); d.marks[markKey(dayKey(now - DAY), 'water')] = { done: true, u: 1 }
    expect(wellnessScore(d, now)).toBe(60)
  })
})

describe('streaks and insights', () => {
  it('counts back from yesterday while today is still open', () => {
    const d = emptyData()
    for (const n of [1, 2, 3, 5]) d.marks[markKey(dayKey(now - n * DAY), 'water')] = { done: true, u: 1 }
    expect(habitStreak(d, 'water', now)).toBe(3)
    d.marks[markKey(dayKey(now), 'water')] = { done: true, u: 1 }
    expect(habitStreak(d, 'water', now)).toBe(4)
    expect(habitStreak(d, 'sleep', now)).toBe(0)
  })
  it('averages by day and leaves empty days empty', () => {
    const d = { ...emptyData(), moods: [mood('happy', now), mood('stressed', now + 1)] }
    const w = daily(d, 7, now)
    expect(w).toHaveLength(7); expect(w[6].avg).toBeCloseTo(0.6); expect(w[0].avg).toBeNull()
  })
  it('gives zero shares, not NaN, with no moods', () => expect(distribution(emptyData()).every(x => x.share === 0)).toBe(true))
  it('stays quiet about habits until there is enough data', () => {
    const d = emptyData()
    for (let i = 0; i < 8; i++) { d.moods.push(mood(i < 4 ? 'happy' : 'sad', now - i * DAY)); if (i < 4) d.marks[markKey(dayKey(now - i * DAY), 'water')] = { done: true, u: 1 } }
    expect(habitEffects(d, now)).toEqual([{ habit: 'Drink water', with: 1, without: expect.closeTo(0.3), days: 8 }])
    expect(habitEffects({ ...d, moods: d.moods.slice(0, 6) }, now)).toEqual([])
  })
})

describe('merging two devices', () => {
  const a = { ...emptyData(), moods: [mood('happy', 1), { ...mood('sad', 2), u: 9, note: 'new' }], marks: { '2026-01-01|water': { done: false, u: 5 } } } as Data
  const b = { ...emptyData(), moods: [mood('sad', 2), mood('good', 3)], marks: { '2026-01-01|water': { done: true, u: 4 } }, deleted: { happy1: 10 } } as Data
  it('keeps both sides, newest edits win and deletes hold', () => {
    const m = merge(a, b)
    expect(m.moods.map(e => e.id)).toEqual(['sad2', 'good3']); expect(m.moods[0].note).toBe('new')
    expect(m.marks['2026-01-01|water'].done).toBe(false)
  })
  it('gives the same result in either order and when repeated', () => {
    expect(merge(a, b)).toEqual(merge(b, a)); expect(merge(merge(a, b), b)).toEqual(merge(a, b))
  })
})
it('drops invalid records from imported files', () => {
  const d = sanitize({ moods: [{ id: 'x', m: 'happy', t: 1 }, { id: 'y', m: '<img>', t: 1 }], marks: { bad: { done: true }, '2026-01-01|a': { done: 'yes' } }, journal: 'no' })
  expect(d.moods).toHaveLength(1); expect(d.marks).toEqual({}); expect(d.journal).toEqual([]); expect(d.habits).toHaveLength(4)
})

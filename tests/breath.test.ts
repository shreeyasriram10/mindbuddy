import { expect, it } from 'vitest'
import { breathAt, PATTERNS } from '../src/lib/breath'
const box = PATTERNS.find(p => p.id === 'box')!
it('walks through the steps with the right countdown', () => {
  expect(breathAt(box, 0)).toMatchObject({ label: 'Breathe in', left: 4, level: 0 })
  expect(breathAt(box, 4.1)).toMatchObject({ label: 'Hold', left: 4, level: 1 })
  expect(breathAt(box, 15.5)).toMatchObject({ label: 'Rest', left: 1, level: 0, breaths: 0 })
  expect(breathAt(box, 16)).toMatchObject({ label: 'Breathe in', breaths: 1 })
})
it('never jumps between steps in any pattern', () => {
  for (const p of PATTERNS) for (let t = 0; t < 60; t += 0.05) expect(Math.abs(breathAt(p, t + 0.05).level - breathAt(p, t).level)).toBeLessThan(0.03)
})

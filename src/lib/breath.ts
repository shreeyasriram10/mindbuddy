export type Pattern = { id: string; name: string; about: string; steps: [label: 'Breathe in' | 'Hold' | 'Breathe out' | 'Rest', seconds: number][] }
export const PATTERNS: Pattern[] = [
  { id: 'even', name: 'Even', about: 'In for 5, out for 5. A good place to start.', steps: [['Breathe in', 5], ['Breathe out', 5]] },
  { id: 'long', name: 'Long out-breath', about: 'In for 4, out for 6. For slowing down.', steps: [['Breathe in', 4], ['Breathe out', 6]] },
  { id: 'classic', name: 'Classic', about: 'In, hold and out for 4 each. The original MindBuddy breath.', steps: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4]] },
  { id: 'box', name: 'Box', about: 'Four equal sides of 4 seconds. For staying focused.', steps: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4], ['Rest', 4]] },
  { id: 'sleep', name: '4-7-8', about: 'In for 4, hold for 7, out for 8. For winding down at night.', steps: [['Breathe in', 4], ['Hold', 7], ['Breathe out', 8]] },
]
const ease = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2

/** Where a breath is after some seconds. `level` is how full the lungs are, from 0 to 1. */
export function breathAt(p: Pattern, elapsed: number) {
  const cycle = p.steps.reduce((s, [, n]) => s + n, 0)
  let t = Math.max(0, elapsed) % cycle
  for (let i = 0; i < p.steps.length; i++) {
    const [label, n] = p.steps[i]
    if (t < n) {
      const k = t / n
      const level = label === 'Breathe in' ? ease(k) : label === 'Breathe out' ? 1 - ease(k) : label === 'Hold' ? 1 : 0
      return { label, step: i, left: Math.ceil(n - t), level, breaths: Math.floor(Math.max(0, elapsed) / cycle) }
    }
    t -= n
  }
  return { label: p.steps[0][0], step: 0, left: p.steps[0][1], level: 0, breaths: 0 }
}

import { useThree } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { Stage } from '../three/Stage'
import { WEATHER } from '../three/weather'
import { World } from '../three/World'
import { NimDrawing } from './Sky'
import type { Mood } from '../lib/types'

export function FlatGlobe({ mood }: { mood: Mood }) {
  const w = WEATHER[mood]
  return <div className="flat"><div style={{ background: `linear-gradient(${w.top}, ${w.low} 62%, ${w.land} 63%)` }}><NimDrawing /></div></div>
}
/** Keeps the whole globe in view when the canvas is taller than it is wide. */
function Fit({ children }: { children: ReactNode }) { const v = useThree(s => s.viewport); return <group scale={Math.min(1, v.width / 2.16)}>{children}</group> }
export default function Globe({ mood, className = 'globe', nim = true }: { mood: Mood; className?: string; nim?: boolean }) {
  return <Stage className={className} camera={{ position: [0, 0, 4.35], fov: 30 }} fallback={<FlatGlobe mood={mood} />}><Fit><World mood={mood} nim={nim} /></Fit></Stage>
}

import type { Mood } from '../lib/types'
import { MOOD_SKY } from '../three/weather'

const CLOUD = 'M13 33c-5 0-8.500-3.600-8.500-8 0-4.300 3.200-7.600 7.300-8C13 11.500 17.500 8 23 8c6 0 10.700 4 11.700 9.300C39 17.600 42 20.900 42 25c0 4.500-3.600 8-8 8z'
/** Small weather pictures, one per mood. Shape carries the meaning as well as colour. */
export function SkyIcon({ mood, size = 32, title }: { mood: Mood; size?: number; title?: string }) {
  const label = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true }
  return (
    <svg viewBox="0 0 46 46" width={size} height={size} style={{ flex: 'none' }} {...label}>
      {mood === 'happy' && <><circle cx="23" cy="23" r="9.500" fill="#ffb92e" />{Array.from({ length: 8 }, (_, i) => <line key={i} x1="23" y1="8.500" x2="23" y2="4.500" stroke="#ffb92e" strokeWidth="3.400" strokeLinecap="round" transform={`rotate(${i * 45} 23 23)`} />)}</>}
      {mood === 'good' && <><circle cx="32" cy="15" r="8.500" fill="#ffc94f" /><path d={CLOUD} fill="#fff" stroke="#2c9a7e" strokeWidth="2.200" transform="translate(-1 6) scale(.92)" /></>}
      {mood === 'neutral' && <><path d={CLOUD} fill="#cfc4f5" transform="translate(9 1) scale(.78)" /><path d={CLOUD} fill="#fff" stroke="#9f84de" strokeWidth="2.200" transform="translate(-1 8) scale(.92)" /></>}
      {mood === 'sad' && <><path d={CLOUD} fill="#cfdcf8" stroke="#1f5fc8" strokeWidth="2.200" transform="translate(2 -3) scale(.92)" />{[13, 23, 33].map((x, i) => <line key={x} x1={x} y1={33 + (i % 2) * 3} x2={x - 2} y2={39 + (i % 2) * 3} stroke="#3b78e0" strokeWidth="3.200" strokeLinecap="round" />)}</>}
      {mood === 'stressed' && <g fill="none" stroke="#d6457a" strokeWidth="3.400" strokeLinecap="round"><path d="M5 17h21c4.500 0 7-2.400 7-5.500S30.700 6.500 28 6.500c-2.300 0-4 1.500-4.200 3.500" /><path d="M9 25h26c3.700 0 6 2.200 6 5s-2.200 4.800-4.800 4.800c-2 0-3.500-1.200-3.900-3" stroke="#b05fc4" /><path d="M5 33h15c3 0 4.800 1.700 4.800 3.800S23 40.500 21 40.500c-1.500 0-2.600-.8-3-2" /></g>}
    </svg>
  )
}
export const skyTitle = (m: Mood) => MOOD_SKY[m]

/** Nim as a flat drawing, for places where a 3D scene would be too much. */
export const NimDrawing = ({ className, shy }: { className?: string; /** Eyes shut, for when you're typing a password. */ shy?: boolean }) => (
  <svg className={className} viewBox="0 0 240 150" aria-hidden="true"><path d="M52 142C20 142 4 118 12 93c7-19 25-27 41-23C55 34 86 10 120 12c32 2 54 22 59 48 27-6 53 12 53 43 0 25-20 39-43 39z" fill="#fff" stroke="#c9bcf7" strokeWidth="4" /><path d="M17 116c32 14 82 12 112 6 40-6 74 0 98-10-6 20-20 28-38 28H52c-18 0-30-8-35-24z" fill="#e4dcfd" />{shy ? <path d="M82 86c5 7 15 7 20 0M136 86c5 7 15 7 20 0" fill="none" stroke="#231a4c" strokeWidth="5" strokeLinecap="round" /> : <><ellipse cx="92" cy="86" rx="8" ry="11" fill="#231a4c" /><ellipse cx="146" cy="86" rx="8" ry="11" fill="#231a4c" /><circle cx="95" cy="81" r="3" fill="#fff" /><circle cx="149" cy="81" r="3" fill="#fff" /></>}<path d="M108 100c4 12 20 12 24 0" fill="none" stroke="#231a4c" strokeWidth="5" strokeLinecap="round" /><ellipse cx="72" cy="103" rx="11" ry="6" fill="#ffa38c" opacity=".75" /><ellipse cx="166" cy="103" rx="11" ry="6" fill="#ffa38c" opacity=".75" /></svg>
)

import type { Mood } from '../lib/types'

/** Every mood is a kind of weather. All 3D scenes and page colours read from this one table. */
export type Weather = {
  top: string; low: string; land: string; tree: string; cloud: string; light: string
  sun: string; sunY: number; sunGlow: number; clouds: number; rain: number; wind: number; bright: number; smile: number
}
export const WEATHER: Record<Mood, Weather> = {
  happy:    { top: '#4E9BFF', low: '#FFE3B0', land: '#7ED08F', tree: '#3FA873', cloud: '#FFFFFF', light: '#FFF1D0', sun: '#FFC93C', sunY: 0.46, sunGlow: 1,    clouds: 0.35, rain: 0, wind: 0.5, bright: 1.15, smile: 1 },
  good:     { top: '#5FB4E8', low: '#D6F5E6', land: '#74CDA8', tree: '#39977F', cloud: '#FFFFFF', light: '#FFF8E6', sun: '#FFD977', sunY: 0.34, sunGlow: 0.7,  clouds: 0.6,  rain: 0, wind: 0.8, bright: 1.05, smile: 0.6 },
  neutral:  { top: '#8E92C9', low: '#E3DDF3', land: '#93B5AC', tree: '#637F8F', cloud: '#F0EDFA', light: '#EEEAFF', sun: '#FFF0CF', sunY: 0.24, sunGlow: 0.25, clouds: 1,    rain: 0, wind: 0.4, bright: 0.92, smile: 0.08 },
  sad:      { top: '#36529C', low: '#9DB9E8', land: '#5D94A3', tree: '#3A6483', cloud: '#B9C6E6', light: '#C9D9FF', sun: '#DCE8FF', sunY: 0.05, sunGlow: 0.1,  clouds: 1,    rain: 1, wind: 0.3, bright: 0.8,  smile: -0.5 },
  stressed: { top: '#5B3A8C', low: '#F2A0A8', land: '#8C7AA8', tree: '#5B4B86', cloud: '#D9B9D8', light: '#FFD0D8', sun: '#FF9D8A', sunY: 0.0,  sunGlow: 0.45, clouds: 1,    rain: 0, wind: 3.2, bright: 0.85, smile: -0.25 },
}
export const MOOD_LABEL: Record<Mood, string> = { happy: 'Happy', good: 'Good', neutral: 'Neutral', sad: 'Sad', stressed: 'Stressed' }
export const MOOD_SKY: Record<Mood, string> = { happy: 'Full sun', good: 'Clear with a breeze', neutral: 'Soft cloud', sad: 'Steady rain', stressed: 'High wind' }

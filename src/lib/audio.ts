import type { SceneId } from '../three/Scenes'

/** Soundscapes made live with Web Audio. There are no audio files to download or license. */
let ctx: AudioContext | null = null
let stop: (() => void) | null = null

function noise(c: AudioContext, brown: boolean) {
  const b = c.createBuffer(2, c.sampleRate * 6, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let last = 0
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = brown ? (last + 0.02 * w) / 1.02 : w; d[i] = brown ? last * 3.2 : w }
    const fade = c.sampleRate >> 1
    for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[d.length - fade + i] * (1 - k) }
  }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = 5.5; return s
}
export function playPlace(id: SceneId, volume = 0.6) {
  stopPlace()
  const c = (ctx ??= new AudioContext()); void c.resume()
  const out = c.createGain(); out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(volume, c.currentTime + 3); out.connect(c.destination)
  const nodes: AudioScheduledSourceNode[] = []; const timers: ReturnType<typeof setInterval>[] = []
  const layer = (brown: boolean, type: BiquadFilterType, freq: number, gain: number, sway?: [rate: number, depth: number]) => {
    const n = noise(c, brown), f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.frequency.value = freq; g.gain.value = gain
    n.connect(f).connect(g).connect(out); n.start(); nodes.push(n)
    if (sway) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = sway[0]; a.gain.value = sway[1]; l.connect(a).connect(g.gain); l.start(); nodes.push(l) }
  }
  const tone = (freq: number, gain: number, rate: number) => {
    const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.value = freq; g.gain.value = gain; l.frequency.value = rate; a.gain.value = gain * 0.7
    o.connect(g).connect(out); l.connect(a).connect(g.gain); o.start(); l.start(); nodes.push(o, l)
  }
  if (id === 'lake') { layer(true, 'lowpass', 520, 0.5, [0.11, 0.32]); layer(false, 'bandpass', 1500, 0.02, [0.13, 0.016]); tone(174.6, 0.022, 0.05); tone(261.6, 0.014, 0.07) }
  if (id === 'rain') { layer(false, 'bandpass', 2600, 0.12, [0.07, 0.025]); layer(false, 'highpass', 6500, 0.03); layer(true, 'lowpass', 260, 0.45, [0.05, 0.15]) }
  if (id === 'aurora') { [98, 146.8, 220, 293.7].forEach((f, i) => tone(f, 0.05 / (1 + i * 0.5), 0.04 + i * 0.017)); layer(true, 'lowpass', 320, 0.22, [0.06, 0.14]) }
  if (id === 'meadow') {
    layer(true, 'lowpass', 700, 0.24, [0.08, 0.14])
    const chirp = () => { const t = c.currentTime + Math.random(); for (let i = 0; i < 3; i++) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 4200 + Math.random() * 120; g.gain.setValueAtTime(0, t + i * 0.07); g.gain.linearRampToValueAtTime(0.012, t + i * 0.07 + 0.015); g.gain.linearRampToValueAtTime(0, t + i * 0.07 + 0.05); o.connect(g).connect(out); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.06) } }
    timers.push(setInterval(chirp, 1300))
  }
  stop = () => { timers.forEach(clearInterval); const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 1.2); nodes.forEach(n => n.stop(t + 1.3)) }
}
export function stopPlace() { stop?.(); stop = null }
/** A soft bell for the start and end of a sitting. */
export function bell() {
  const c = (ctx ??= new AudioContext()); void c.resume()
  for (const [f, v] of [[528, 0.12], [1056, 0.04], [1584, 0.018]]) { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 4); o.connect(g).connect(c.destination); o.start(); o.stop(t + 4) }
}

import type { SceneId } from '../three/Scenes'
export const PLACES: { id: SceneId; name: string; about: string }[] = [
  { id: 'lake', name: 'Lake at dawn', about: 'Slow water and early light' },
  { id: 'rain', name: 'Night rain', about: 'Steady rain on dark water' },
  { id: 'aurora', name: 'Northern sky', about: 'Low hum, snow and moving light' },
  { id: 'meadow', name: 'Firefly meadow', about: 'Warm dusk and crickets' },
]
/** Shown one at a time, spread across the sitting. */
export const GUIDANCE = [
  'Let yourself arrive. There is nothing to do here.', 'Feel where your body meets the ground.', 'Notice one breath, all the way in and all the way out.',
  'If your mind wanders, that is fine. Come back to a sound.', 'Let your jaw and shoulders soften.', 'Notice what is here without changing it.',
  'Begin again, as many times as you need.', 'Take in the whole place at once.', 'Slowly, let the room come back. Move your fingers.',
]

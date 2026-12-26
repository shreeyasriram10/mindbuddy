import type { SceneId } from '../three/Scenes'
export const PLACES: { id: SceneId; name: string; about: string }[] = [
  { id: 'lake', name: 'Lake at dawn', about: "Still water, nobody else awake yet" },
  { id: 'rain', name: 'Night rain', about: "For when you like the sound of rain but want to stay dry" },
  { id: 'aurora', name: 'Northern sky', about: 'Snow, stars and a low hum' },
  { id: 'meadow', name: 'Firefly meadow', about: 'A warm evening, with crickets' },
]
/** Shown one at a time, spread across the sitting. */
export const GUIDANCE = [
  "Settle in. There's nothing you need to do here.", 'Feel the chair, or the floor, holding you up.', 'Follow one breath all the way in, and all the way out.',
  "If your mind wandered off, that's okay. Everyone's does.", 'Unclench your jaw. Let your shoulders drop.', "Just look around for a bit.",
  'Drifted again? Come back to the sound.', "You're doing fine.", 'Nearly there. Wiggle your fingers and come back slowly.',
]

export const MOODS = ['happy', 'good', 'neutral', 'sad', 'stressed'] as const
export type Mood = (typeof MOODS)[number]

/** `u` is the last-updated time. The newest version of a record wins when two devices merge. */
export type MoodEntry = { id: string; m: Mood; t: number; u: number; note?: string; tags?: string[] }
export type Habit = { id: string; name: string; order: number; u: number }
export type HabitMark = { done: boolean; u: number }
export type JournalEntry = { id: string; t: number; u: number; body: string; prompt?: string }
export type Session = { id: string; t: number; u: number; kind: 'breathe' | 'meditate'; name: string; seconds: number }
export type SavedThought = { id: string; text: string; u: number }

export type Data = {
  version: 2
  moods: MoodEntry[]
  habits: Habit[]
  /** Key is `YYYY-MM-DD|habitId` in local time. */
  marks: Record<string, HabitMark>
  journal: JournalEntry[]
  sessions: Session[]
  thoughts: SavedThought[]
  /** Record id to deletion time, so a delete is not undone by a merge. */
  deleted: Record<string, number>
}

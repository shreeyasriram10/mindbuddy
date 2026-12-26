import type { Mood } from '../lib/types'
/** The first five are from MindBuddy v1. */
export const THOUGHTS = [
  'You are stronger than you think.', 'Progress matters more than perfection.', 'Every day is a fresh start.', 'Your feelings are valid.', 'You are worthy of care and kindness.',
  'You can do this slowly.', 'Rest is part of the work.', 'One small thing is enough for now.', 'You have come through hard days before.', 'You are allowed to ask for help.',
]
export const TIPS = [
  'Take a 5-minute break.', 'Drink a glass of water.', 'Go for a short walk.', 'Name one thing you are grateful for today.', 'Stretch for two minutes.',
  'Open a window and look at the farthest thing you can see.', 'Send one kind message.', 'Put your phone in another room for ten minutes.', 'Let your shoulders drop.', 'Write tomorrow\'s first task down, then leave it.',
]
export const MOOD_MESSAGE: Record<Mood, string> = {
  happy: 'Sun is out. Enjoy it, and maybe note what brought it.',
  good: 'A clear day. Little wins count.',
  neutral: 'Soft cloud is weather too. A steady day is fine.',
  sad: 'It is okay to slow down. You do not have to push the rain away.',
  stressed: 'High wind. One small break, one slow breath.',
}
export const TAGS = ['Sleep', 'Study', 'Work', 'Family', 'Friends', 'Health', 'Money', 'Weather', 'News', 'Just because']
export const PROMPTS = [
  'What took the most energy today?', 'What went a little better than you expected?', 'What are you carrying that is not yours?',
  'Describe today as weather. What kind of sky was it?', 'What would you tell a friend who had your day?', 'What do you want less of this week?',
  'Who made today easier, and how?', 'What are you looking forward to, even slightly?', 'What did you notice on the way somewhere?',
]

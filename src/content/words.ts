import type { Mood } from '../lib/types'
export const THOUGHTS = [
  "You're stronger than you think.", "It doesn't have to be perfect. It just has to be a bit further along.", "Tomorrow's a clean page.", 'What you feel makes sense, even if you can\'t explain it.',
  'Be as nice to yourself as you\'d be to a friend.', "There's no rush. Go at your own speed.", 'Resting is not the same as giving up.', 'One small thing is plenty for today.',
  "You've had hard days before, and you got through every one.", "Asking for help is allowed. It's actually pretty brave.",
]
export const TIPS = [
  'Get up and leave your desk for five minutes.', 'Go drink a glass of water. A whole one.', 'Take the long way to wherever you\'re going next.', 'Think of one thing that went okay today.', 'Stand up and stretch like you just woke up.',
  'Open a window and find the farthest thing you can see.', 'Text someone just to say hi.', 'Leave your phone in another room for ten minutes.', 'Drop your shoulders. They were up by your ears, right?', "Write down tomorrow's first task, then stop thinking about it.",
]
export const MOOD_MESSAGE: Record<Mood, string> = {
  happy: 'Love that for you! Want to jot down what made it good?',
  good: 'Nice. Good days are worth writing down too.',
  neutral: "Just okay is a perfectly fine way to be.",
  sad: "Sorry it's a rough one. You don't have to fix anything right now.",
  stressed: "That's a lot at once. Want to take one slow breath before the next thing?",
}
export const TAGS = ['Sleep', 'Studies', 'Work', 'Family', 'Friends', 'Health', 'Money', 'Weather', 'News', 'No idea']
export const PROMPTS = [
  'What drained you today?', 'What went better than you thought it would?', "What are you worrying about that isn't yours to fix?",
  'If today were weather, what would it be?', 'What would you say to a friend who had your day?', 'What could you do with less of this week?',
  'Who made today a bit easier?', 'What are you looking forward to, even a little?', "What's something small you noticed today?",
]

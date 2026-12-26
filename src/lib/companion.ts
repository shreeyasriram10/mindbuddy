import { looksLikeCrisis } from './safety'

export type Reply = { text: string; links?: { to: string; label: string }[]; crisis?: boolean }
const L = {
  breathe: { to: '/app/breathe', label: 'Breathe for a minute' }, sit: { to: '/app/meditate', label: 'Sit by the lake' },
  write: { to: '/app/journal', label: 'Write it down' }, learn: (slug: string, label: string) => ({ to: `/app/learn/${slug}`, label }),
}
const TOPICS: { match: RegExp; replies: Reply[] }[] = [
  { match: /\b(panic\w*|anxi\w*|worr(y|ied|ying)|nervous|scared|overthink\w*)\b/i, replies: [
    { text: 'That sounds like a lot of worry to carry. Before we go further, look around and name five things you can see. What is the first one?', links: [L.learn('anxiety-support', 'Grounding, step by step')] },
    { text: 'Worry likes to talk about later. What is one thing that is true right now, in the room you are in?', links: [L.breathe] }] },
  { match: /\b(exam\w*|test|deadline\w*|assignment\w*|placement\w*|interview\w*|study\w*|marks|project|work|boss|office)\b/i, replies: [
    { text: 'That is a real load. If you could only move one small piece of it today, which would make tomorrow lighter?', links: [L.learn('productivity', 'Planning a kinder day')] },
    { text: 'When everything feels urgent, it helps to get it out of your head. Want to list it all, then circle one?', links: [L.write] }] },
  { match: /\b(sleep\w*|insomnia|awake|tired|exhausted|nightmare\w*)\b/i, replies: [
    { text: 'Being tired makes everything heavier. What has the last hour before bed looked like this week?', links: [L.learn('sleep-wellness', 'A softer evening')] },
    { text: 'If you are up right now, you do not have to force sleep. Resting quietly still counts. Shall we slow your breath down?', links: [L.breathe] }] },
  { match: /\b(lonely|alone|no one|nobody|friend\w*|left out|miss(ing)?)\b/i, replies: [
    { text: 'Feeling on your own with something hurts. Is there one person you could send a small message to today, even just "thinking of you"?' },
    { text: 'I am glad you said it, even to a cloud. I am only software, so I would love for a person to hear it too. Who feels easiest to talk to?', links: [L.write] }] },
  { match: /\b(angry|anger|furious|annoyed|frustrat\w*|unfair|fight|argument)\b/i, replies: [
    { text: 'Something crossed a line for you. What do you wish had happened instead?', links: [L.write] },
    { text: 'Anger moves through the body. A brisk walk or a few long out-breaths can take the edge off before you decide what to do.', links: [L.breathe] }] },
  { match: /\b(sad|cry\w*|down|low|empty|hopeless|heartbr\w*|grief|died|lost)\b/i, replies: [
    { text: 'I am sorry it is heavy today. You do not have to fix it right now. Do you want to say a little about what it is like?', links: [L.write] },
    { text: 'That sounds painful. Has it been like this for a few days, or is today different? If it stays for two weeks or more, a doctor or counsellor can really help.', links: [L.learn('emotional-balance', 'Making room for a feeling')] }] },
  { match: /\b(happy|great|good|proud|excited|grateful|better|passed|won)\b/i, replies: [
    { text: 'I like hearing that. What part of it do you want to remember in a month?', links: [L.write] },
    { text: 'Good. Stay with it for one breath before the next thing. What helped it happen?' }] },
  { match: /\b(who are you|are you (real|human|a bot|ai)|what are you)\b/i, replies: [{ text: 'I am Nim, the cloud from your globe. I am software: here I pick from replies written in advance, based on words in your message. I cannot understand you the way a person can.' }] },
  { match: /^\s*(hi|hello|hey|namaste|vanakkam)\b/i, replies: [{ text: 'Hello. How is the weather in there today?' }] },
]
const OPEN: Reply[] = [
  { text: 'Tell me a little more. What is the part that keeps coming back?' },
  { text: 'I hear you. Where do you notice it in your body, if anywhere?', links: [L.breathe] },
  { text: 'Thank you for saying it. What would make the next hour one step easier?', links: [L.sit, L.write] },
]
/** Replies on this device, with no network. `turn` rotates replies so they do not repeat. */
export function localReply(text: string, turn: number): Reply {
  if (looksLikeCrisis(text)) return crisisReply
  const topic = TOPICS.find(t => t.match.test(text))
  const from = topic?.replies ?? OPEN
  return from[turn % from.length]
}
export const crisisReply: Reply = { crisis: true, text: 'I am really glad you told me. You deserve a person with you right now. Please call, or show this to someone near you.' }

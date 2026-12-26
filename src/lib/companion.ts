import { looksLikeCrisis } from './safety'

export type Reply = { text: string; links?: { to: string; label: string }[]; crisis?: boolean }
const L = {
  breathe: { to: '/app/breathe', label: 'Breathe with me' }, sit: { to: '/app/meditate', label: 'Go sit by the lake' },
  write: { to: '/app/journal', label: 'Write it down' }, learn: (slug: string, label: string) => ({ to: `/app/learn/${slug}`, label }),
}
const TOPICS: { match: RegExp; replies: Reply[] }[] = [
  { match: /\b(panic\w*|anxi\w*|worr(y|ied|ying)|nervous|scared|overthink\w*)\b/i, replies: [
    { text: "Ugh, that sounds exhausting. Try something with me? Look around and tell me five things you can see. What's the first one?", links: [L.learn('anxiety-support', 'Show me the whole trick')] },
    { text: "Worry loves talking about later. What's actually happening right now, in the room you're in?", links: [L.breathe] }] },
  { match: /\b(exam\w*|test|deadline\w*|assignment\w*|placement\w*|interview\w*|study\w*|studies|marks|project|work|boss|office)\b/i, replies: [
    { text: "That's a lot on your plate. If you could finish just one bit of it today, which bit would make tomorrow easier?", links: [L.learn('productivity', 'Help me plan')] },
    { text: "When it all feels urgent, I'd get it out of your head first. Want to write the whole list down and then circle one thing?", links: [L.write] }] },
  { match: /\b(sleep\w*|insomnia|awake|tired|exhausted|nightmare\w*)\b/i, replies: [
    { text: "Everything's harder when you're tired. What do you usually end up doing in the last hour before bed?", links: [L.learn('sleep-wellness', "Things that might help")] },
    { text: "If you're lying there awake, don't fight it. Just resting still does you some good. Shall we slow your breathing down?", links: [L.breathe] }] },
  { match: /\b(lonely|alone|no one|nobody|friend\w*|left out|miss(ing)?)\b/i, replies: [
    { text: 'That hurts. Is there someone you could text today? It can be tiny, like "hey, was thinking of you".' },
    { text: "I'm glad you told me. But I'm just a cloud in an app, and I'd love for a real person to hear this too. Who's easiest to talk to?", links: [L.write] }] },
  { match: /\b(angry|anger|furious|annoyed|frustrat\w*|unfair|fight|argument)\b/i, replies: [
    { text: "Yeah, I'd want to know more about that. What do you wish had happened instead?", links: [L.write] },
    { text: "That kind of anger needs somewhere to go. A fast walk or a few long breaths out can take the edge off before you decide anything.", links: [L.breathe] }] },
  { match: /\b(sad|cry\w*|down|low|empty|hopeless|heartbr\w*|grief|died|lost)\b/i, replies: [
    { text: "I'm sorry. You don't have to fix it tonight. Do you want to tell me a bit about it?", links: [L.write] },
    { text: "That sounds really heavy. Has it been like this for a while, or is it just today? If it's been two weeks or more, a doctor or counsellor can really help.", links: [L.learn('emotional-balance', 'When a feeling is really big')] }] },
  { match: /\b(happy|great|good|proud|excited|grateful|better|passed|won)\b/i, replies: [
    { text: "Oh, that's lovely! What bit of it do you want to remember a month from now?", links: [L.write] },
    { text: "Yes! Enjoy it for a second before you run off to the next thing. What helped?" }] },
  { match: /\b(who are you|are you (real|human|a bot|ai)|what are you)\b/i, replies: [{ text: "I'm Nim, the cloud from your globe! I'm not a person, though. I pick from replies that were written ahead of time, going by the words you use. So I'll get it wrong sometimes." }] },
  { match: /^\s*(hi|hello|hey|namaste|vanakkam)\b/i, replies: [{ text: "Hey you. How's the weather in there today?" }] },
]
const OPEN: Reply[] = [
  { text: "Tell me a bit more? What's the part that keeps coming back?" },
  { text: 'Got it. Do you feel it anywhere in your body, like your chest or your shoulders?', links: [L.breathe] },
  { text: "Thanks for telling me. What would make the next hour a little easier?", links: [L.sit, L.write] },
]
/** Replies on this device, with no network. `turn` rotates replies so they do not repeat. */
export function localReply(text: string, turn: number): Reply {
  if (looksLikeCrisis(text)) return crisisReply
  const topic = TOPICS.find(t => t.match.test(text))
  const from = topic?.replies ?? OPEN
  return from[turn % from.length]
}
export const crisisReply: Reply = { crisis: true, text: "I'm really glad you told me. You shouldn't have to be alone with this. Please call one of these numbers, or show this to someone near you." }

/**
 * Spots messages that may mean someone is in danger, so help is shown at once and before any AI
 * is involved. It is deliberately broad: showing help when it is not needed costs little.
 */
const PATTERNS = [
  /\bsuicid/i, /\bkill(ing)? my ?self\b/i, /\b(end|ending|take|taking) my (own )?life\b/i, /\bend it all\b/i,
  /\b(want|wanna|wish|ready|going) (to )?(die|be dead|disappear forever)\b/i, /\bwish i (was|were) (dead|never born)\b/i,
  /\b(don'?t|do not|dont) (want to|wanna) (live|be alive|exist|be here any ?more|wake up)\b/i,
  /\bno (reason|point) (to|in) (live|living|going on)\b/i, /\bbetter off (dead|without me)\b/i, /\bcan'?t go on\b/i,
  /\b(hurt|hurting|harm|harming|cut|cutting) my ?self\b/i, /\bself[- ]?harm/i, /\b(not|am not|isn'?t) safe (at home|with myself|right now)\b/i,
]
export const looksLikeCrisis = (text: string) => { const t = text.replace(/[\u2018\u2019]/g, "'"); return PATTERNS.some(p => p.test(t)) }

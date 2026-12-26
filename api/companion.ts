import { companionAuth, companionReady, SYSTEM } from '../server/companion.js'
import { clientId, HttpError, json, limit, readBody, route } from '../server/http.js'
import { looksLikeCrisis } from '../src/lib/safety.js'

export const POST = route(async req => {
  if (!companionReady(req)) throw new HttpError(503, "AI replies aren't switched on.")
  const { messages } = await readBody(req)
  if (!Array.isArray(messages) || !messages.length) throw new HttpError(400, 'Write something first.')
  const clean = messages.slice(-12).flatMap((m: unknown) => {
    const { role, content } = (m ?? {}) as { role?: unknown; content?: unknown }
    return (role === 'user' || role === 'assistant') && typeof content === 'string' && content.trim() ? [{ role, content: content.slice(0, 1200) }] : []
  })
  const last = clean.at(-1)
  if (last?.role !== 'user') throw new HttpError(400, 'Write something first.')
  if (looksLikeCrisis(last.content)) return json({ reply: null, crisis: true })
  await limit(`companion:${clientId(req)}`, 20, 600)
  await limit(`companion-day:${new Date().toISOString().slice(0, 10)}`, Number(process.env.COMPANION_DAILY_LIMIT) || 200, 86400)

  const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(25_000),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${companionAuth(req)}` },
    body: JSON.stringify({ model: process.env.COMPANION_MODEL, max_tokens: 400, reasoning: { effort: 'none' }, messages: [{ role: 'system', content: SYSTEM }, ...clean] }),
  }).catch(() => null)
  if (!res?.ok) { console.error('[companion] gateway status', res?.status ?? 'unreachable', (await res?.text().catch(() => ''))?.slice(0, 300) ?? ''); throw new HttpError(502, "The AI didn't answer.") }
  const out = await res.json() as { choices?: { message?: { content?: string } }[] }
  const reply = out.choices?.[0]?.message?.content?.trim()
  if (!reply) throw new HttpError(502, "The AI didn't answer.")
  return json({ reply, crisis: false })
})

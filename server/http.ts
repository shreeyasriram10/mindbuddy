import { createHash } from 'node:crypto'
import { db, hasDatabase } from './db.js'

export class HttpError extends Error { constructor(public status: number, message: string) { super(message) } }
export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })
/** A locked vault as the app sends it: two base64 parts. */
export const isBox = (b: unknown): b is string => typeof b === 'string' && /^[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/.test(b)
export const sha = (s: string) => createHash('sha256').update(s).digest('hex')

/** Error handling for every route. Details go to the server log, never to the visitor. */
export const route = (fn: (req: Request) => Promise<Response>) => async (req: Request) => {
  try { return await fn(req) } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status)
    console.error('[api]', new URL(req.url).pathname, e instanceof Error ? e.message : 'unknown error')
    return json({ error: "Something broke on our end. Give it a minute and try again." }, 500)
  }
}
/** Reads JSON from our own pages only. Requests started by other sites are refused. */
export async function readBody(req: Request, maxBytes = 20_000): Promise<Record<string, unknown>> {
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) throw new HttpError(403, "That didn't come from MindBuddy, so we stopped it.")
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'Send JSON.')
  const text = await req.text()
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(413, "That's too big to save.")
  try { const b = JSON.parse(text); if (b && typeof b === 'object' && !Array.isArray(b)) return b } catch { /* handled below */ }
  throw new HttpError(400, "We couldn't read that. Try again?")
}
export const clientId = (req: Request) => sha(req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local').slice(0, 24)

const memory = new Map<string, { count: number; resets: number }>()
/** Shared through Postgres when it is set up, otherwise per server instance. */
export async function limit(key: string, max: number, seconds: number) {
  let count: number
  if (hasDatabase()) {
    const [row] = await db<{ count: number }>(
      `insert into rate_limits (key, count, resets_at) values ($1, 1, now() + make_interval(secs => $2))
       on conflict (key) do update set count = case when rate_limits.resets_at < now() then 1 else rate_limits.count + 1 end,
         resets_at = case when rate_limits.resets_at < now() then now() + make_interval(secs => $2) else rate_limits.resets_at end
       returning count`, [key, seconds])
    count = row.count
  } else {
    const now = Date.now(); const seen = memory.get(key)
    if (memory.size > 5000) memory.clear()
    const next = !seen || seen.resets < now ? { count: 1, resets: now + seconds * 1000 } : { ...seen, count: seen.count + 1 }
    memory.set(key, next); count = next.count
  }
  if (count > max) throw new HttpError(429, "That's a lot of tries. Wait a few minutes, then have another go.")
}

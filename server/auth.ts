import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { db, hasDatabase } from './db.js'
import { HttpError, sha } from './http.js'

const DAYS = 30
export const hashKey = (authKey: string, salt: string) => new Promise<Buffer>((ok, no) =>
  scrypt(authKey, Buffer.from(salt, 'hex'), 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k))))
export async function verifyKey(authKey: string, salt: string, hash: string) {
  return timingSafeEqual(await hashKey(authKey, salt), Buffer.from(hash, 'hex'))
}
export const newSalt = () => randomBytes(16).toString('hex')
export function needDatabase() { if (!hasDatabase()) throw new HttpError(503, "Accounts aren't switched on yet. Everything you write is still saved on this device.") }

const local = (req: Request) => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(new URL(req.url).host)
const name = (req: Request) => (local(req) ? 'mb_session' : '__Host-mb_session')
const cookie = (req: Request, value: string, maxAge: number) =>
  `${name(req)}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${local(req) ? '' : '; Secure'}`
const token = (req: Request) => req.headers.get('cookie')?.split(/;\s*/).find(c => c.startsWith(`${name(req)}=`))?.split('=')[1]

export const sessionHash = (req: Request) => sha(token(req) ?? '')

export async function openSession(req: Request, userId: string) {
  const t = randomBytes(32).toString('base64url')
  await db(`delete from sessions where expires_at < now()`)
  await db(`delete from rate_limits where resets_at < now()`)
  await db(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [sha(t), userId, DAYS])
  return cookie(req, t, DAYS * 86400)
}
export async function closeSession(req: Request) {
  const t = token(req)
  if (t) await db(`delete from sessions where token_hash = $1`, [sha(t)])
  return cookie(req, '', 0)
}
export async function currentUser(req: Request) {
  const t = token(req)
  if (!t) return null
  const [u] = await db<{ id: string; email: string; auth_salt: string; auth_hash: string }>(
    `select u.* from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [sha(t)])
  return u ?? null
}
export async function requireUser(req: Request) {
  needDatabase()
  const u = await currentUser(req)
  if (!u) throw new HttpError(401, "You'll need to sign in first.")
  return u
}

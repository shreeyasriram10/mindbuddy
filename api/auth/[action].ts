import { closeSession, currentUser, hashKey, needDatabase, newSalt, openSession, requireUser, verifyKey } from '../../server/auth.js'
import { db } from '../../server/db.js'
import { clientId, HttpError, json, limit, readBody, route, sha } from '../../server/http.js'

const action = (req: Request) => new URL(req.url).pathname.split('/').pop()
const DUMMY_SALT = '00'.repeat(16)

export const GET = route(async req => {
  if (action(req) !== 'me') throw new HttpError(404, 'Not found.')
  needDatabase()
  return json({ email: (await currentUser(req))?.email ?? null })
})

export const POST = route(async req => {
  needDatabase()
  const body = await readBody(req)
  const what = action(req)
  if (what === 'logout') return json({ ok: true }, 200, { 'set-cookie': await closeSession(req) })

  const authKey = body.authKey
  if (typeof authKey !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(authKey)) throw new HttpError(400, "We couldn't read that. Try again?")
  await limit(`auth-ip:${clientId(req)}`, 30, 900)

  if (what === 'delete') {
    const user = await requireUser(req)
    await limit(`auth-email:${sha(user.email)}`, 10, 900)
    if (!(await verifyKey(authKey, user.auth_salt, user.auth_hash))) throw new HttpError(403, "That's not the right password.")
    await db(`delete from users where id = $1`, [user.id])
    return json({ ok: true }, 200, { 'set-cookie': await closeSession(req) })
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "That email doesn't look right.")
  await limit(`auth-email:${sha(email)}`, 10, 900)

  if (what === 'register') {
    const salt = newSalt()
    const [user] = await db<{ id: string }>(`insert into users (email, auth_salt, auth_hash) values ($1, $2, $3) on conflict (email) do nothing returning id`,
      [email, salt, (await hashKey(authKey, salt)).toString('hex')])
    if (!user) throw new HttpError(409, "You already have an account with that email. Try signing in.")
    return json({ email }, 201, { 'set-cookie': await openSession(req, user.id) })
  }
  if (what === 'login') {
    const [user] = await db<{ id: string; auth_salt: string; auth_hash: string }>(`select * from users where email = $1`, [email])
    // Do the same work when the account is missing, so timing does not reveal who has one.
    const ok = await verifyKey(authKey, user?.auth_salt ?? DUMMY_SALT, user?.auth_hash ?? '00'.repeat(32))
    if (!user || !ok) throw new HttpError(401, "That email and password don't match.")
    return json({ email }, 200, { 'set-cookie': await openSession(req, user.id) })
  }
  throw new HttpError(404, 'Not found.')
})

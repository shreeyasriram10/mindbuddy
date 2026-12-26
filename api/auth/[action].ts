import { closeSession, currentUser, hashKey, needDatabase, newSalt, openSession, requireUser, sessionHash, verifyKey } from '../../server/auth.js'
import { db } from '../../server/db.js'
import { clientId, HttpError, isBox, json, limit, readBody, route, sha } from '../../server/http.js'

const action = (req: Request) => new URL(req.url).pathname.split('/').pop()
const AUTH_KEY = /^[A-Za-z0-9+/]{43}=$/
const DUMMY_SALT = '00'.repeat(16)

export const GET = route(async req => {
  if (action(req) !== 'me') throw new HttpError(404, 'Not found.')
  needDatabase()
  return json({ email: (await currentUser(req))?.email ?? null })
})

export const POST = route(async req => {
  needDatabase()
  const what = action(req)
  const body = await readBody(req, what === 'password' ? 4_000_000 : undefined)
  if (what === 'logout') return json({ ok: true }, 200, { 'set-cookie': await closeSession(req) })

  const authKey = body.authKey
  if (typeof authKey !== 'string' || !AUTH_KEY.test(authKey)) throw new HttpError(400, "We couldn't read that. Try again?")
  await limit(`auth-ip:${clientId(req)}`, 30, 900)

  if (what === 'delete') {
    const user = await requireUser(req)
    await limit(`auth-email:${sha(user.email)}`, 10, 900)
    if (!(await verifyKey(authKey, user.auth_salt, user.auth_hash))) throw new HttpError(403, "That's not the right password.")
    await db(`delete from users where id = $1`, [user.id])
    return json({ ok: true }, 200, { 'set-cookie': await closeSession(req) })
  }

  if (what === 'password') {
    const user = await requireUser(req)
    const { newAuthKey, version, box } = body
    if (typeof newAuthKey !== 'string' || !AUTH_KEY.test(newAuthKey) || !Number.isInteger(version) || !isBox(box)) throw new HttpError(400, "We couldn't read that. Try again?")
    await limit(`auth-email:${sha(user.email)}`, 10, 900)
    if (!(await verifyKey(authKey, user.auth_salt, user.auth_hash))) throw new HttpError(403, "That's not your current password.")
    const salt = newSalt()
    // One statement, so the password and the vault it unlocks can never disagree. Other devices are signed out.
    const [saved] = await db<{ version: number }>(`with v as (
        insert into vaults (user_id, version, box) select $1::uuid, 1, $2 where $3::int = 0 or exists (select 1 from vaults where user_id = $1::uuid)
        on conflict (user_id) do update set box = excluded.box, version = vaults.version + 1, updated_at = now() where vaults.version = $3::int returning version),
      u as (update users set auth_salt = $4, auth_hash = $5 where id = $1::uuid and exists (select 1 from v)),
      s as (delete from sessions where user_id = $1::uuid and token_hash <> $6 and exists (select 1 from v))
      select version from v`, [user.id, box, version, salt, (await hashKey(newAuthKey, salt)).toString('hex'), sessionHash(req)])
    if (!saved) throw new HttpError(409, 'Your other device got there first.')
    return json({ version: saved.version })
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

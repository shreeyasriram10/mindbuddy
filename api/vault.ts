import { requireUser } from '../server/auth.js'
import { db } from '../server/db.js'
import { HttpError, json, readBody, route } from '../server/http.js'

export const GET = route(async req => {
  const user = await requireUser(req)
  const [v] = await db<{ version: number; box: string }>(`select version, box from vaults where user_id = $1`, [user.id])
  return json(v ?? { version: 0, box: null })
})

/** Saves only when the caller saw the latest version. Otherwise 409, and the app merges and retries. */
export const PUT = route(async req => {
  const user = await requireUser(req)
  const { version, box } = await readBody(req, 4_000_000)
  if (!Number.isInteger(version) || typeof box !== 'string' || !/^[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/.test(box)) throw new HttpError(400, "We couldn't read that. Try again?")
  const [saved] = version === 0
    ? await db<{ version: number }>(`insert into vaults (user_id, version, box) values ($1, 1, $2) on conflict (user_id) do nothing returning version`, [user.id, box])
    : await db<{ version: number }>(`update vaults set box = $2, version = version + 1, updated_at = now() where user_id = $1 and version = $3 returning version`, [user.id, box, version])
  if (!saved) throw new HttpError(409, 'Your other device got there first.')
  return json({ version: saved.version })
})

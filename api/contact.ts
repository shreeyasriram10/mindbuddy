import { db, hasDatabase } from '../server/db.js'
import { clientId, HttpError, json, limit, readBody, route } from '../server/http.js'

export const POST = route(async req => {
  if (!hasDatabase()) throw new HttpError(503, "The contact form isn't switched on yet.")
  const body = await readBody(req)
  const field = (k: string, max: number) => (typeof body[k] === 'string' ? (body[k] as string).trim().slice(0, max) : '')
  const name = field('name', 120), email = field('email', 254), message = field('message', 4000)
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "We need your name, a working email and a message.")
  await limit(`contact:${clientId(req)}`, 5, 3600)
  await db(`insert into messages (name, email, body) values ($1, $2, $3)`, [name, email, message])
  return json({ ok: true }, 201)
})

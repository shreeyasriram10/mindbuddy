import { hasDatabase } from '../server/db.js'
import { companionReady } from '../server/companion.js'
import { json, route } from '../server/http.js'

export const GET = route(async req => json({ accounts: hasDatabase(), contact: hasDatabase(), companion: companionReady(req) }))

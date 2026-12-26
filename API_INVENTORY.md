# API inventory

## MindBuddy API

All routes are Vercel functions in `/api`, return JSON, and answer errors as `{ "error": "message" }`.

| Route | Method | Needs | Purpose |
| --- | --- | --- | --- |
| `/api/health` | GET | Nothing | Which optional features are set up |
| `/api/auth/me` | GET | Database | Signed-in email, or null |
| `/api/auth/register` | POST | Database | `{ email, authKey }` creates an account and session |
| `/api/auth/login` | POST | Database | `{ email, authKey }` opens a session |
| `/api/auth/logout` | POST | Database | Ends the session |
| `/api/auth/password` | POST | Session | `{ authKey, newAuthKey, version, box }` changes the password and vault together |
| `/api/auth/delete` | POST | Session | `{ authKey }` deletes the account and vault |
| `/api/vault` | GET | Session | `{ version, box }`, where `box` is ciphertext |
| `/api/vault` | PUT | Session | Saves if `version` is current, otherwise 409 |
| `/api/contact` | POST | Database | `{ name, email, message }` |
| `/api/companion` | POST | Model set | `{ messages }` returns `{ reply, crisis }` |

`authKey` is derived in the browser. The password itself is never sent.

## Outside services

| Service | Status | Needs | Docs |
| --- | --- | --- | --- |
| Vercel AI Gateway (`/v1/chat/completions`) | Reaches the gateway from Vercel, which refuses until a card is on the Vercel account (`customer_verification_required`). Tested against a stand-in, not yet with a real model. Off on the live site | `COMPANION_MODEL`, plus OIDC on Vercel or `AI_GATEWAY_API_KEY`. Paid | https://vercel.com/docs/ai-gateway |
| Postgres | Connected on the live site through Neon (free plan, Washington, D.C.). Previews have no database, so they never touch real accounts | `DATABASE_URL` or `POSTGRES_URL` | https://www.postgresql.org/docs |

No other third-party service is called while the site runs. Fonts are served from the site itself.

## Browser APIs

Web Audio (soundscapes and bell), Web Crypto (encryption), IndexedDB (vault key), localStorage (entries), Screen Wake Lock (during meditation, where supported), WebGL 2 (3D).

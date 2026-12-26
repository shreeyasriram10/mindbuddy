# Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages] --> Store[Local store\nlocalStorage]
    UI --> Scenes[3D scenes\nReact Three Fiber]
    Store <--> Sync[Sync client\nmerge + AES-GCM]
    Key[(Vault key\nIndexedDB)] --> Sync
  end
  subgraph Vercel
    Static[Static files]
    API[Functions in /api]
  end
  Sync <-->|ciphertext only| API
  UI -->|optional| API
  API --> DB[(Postgres\noptional)]
  API --> GW[Vercel AI Gateway\noptional]
```

## Decisions

**Local first.** The browser copy is the source of truth, so the app works with no account, no database and no connection. Sync is an addition.

**The server cannot read entries.** One password gives two unrelated keys (PBKDF2, 600,000 rounds, then HKDF). The sign-in key goes to the server, which keeps only a salted scrypt hash. The vault key stays on the device as a non-extractable `CryptoKey`. The cost is that a forgotten password cannot be reset, and the app says so.

**Changing a password.** The browser unlocks the vault with the old key, locks it with the new one, and sends both changes together. The server applies them in one SQL statement, so the password and the vault it unlocks cannot disagree. Every other device is signed out.

**Shared devices.** Signing out keeps entries on the device by default, and can clear them once they are safely synced. The device remembers which account last synced here (`mb_owner`), so signing in as someone else asks before two diaries are combined.

**Merging without a server.** Because the server sees only ciphertext, devices merge. Each record has an update time and the newest wins; deletes are remembered. Saving uses a version number: a stale save gets a 409, then the client pulls, merges and retries. Device clocks decide "newest", so a badly wrong clock can win.

**One table for weather.** `src/three/weather.ts` defines each mood's sky, light, clouds, rain, wind and Nim's expression.

**Built in code.** Nim, the globe and all four places are geometry and shaders, so there are no model or texture downloads. Place thumbnails are captures of the same scenes.

**Safety before AI.** `src/lib/safety.ts` runs in the browser and again in the API. A message that suggests danger shows helplines and is not sent to a model.

**Old data.** v1 keys (`mb_moods`, `mb_goals`) are read once and left unchanged, so rolling back to v1 is safe. Entries made in v2 would not appear in v1.

## Folders

```
api/          Vercel functions (one file per route)
server/       Shared server code: database, sessions, limits, companion rules
src/three/    Globe, Nim, places, canvas wrapper
src/lib/      Data model, store, crypto, sync, safety, sound, breathing
src/pages/    One file per page
src/content/  Guides, prompts, words
tests/        Unit and API tests; e2e/ has the browser run
legacy/v1/    The original site
```

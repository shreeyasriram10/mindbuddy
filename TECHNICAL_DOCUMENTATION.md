# Technical documentation

## Languages

TypeScript (app, API, tests), GLSL (shaders), CSS, HTML, SQL (schema and queries), Python (browser test script).

## Libraries

| Library | Version | Used for | Docs |
| --- | --- | --- | --- |
| React | 19.3.1 | Interface | https://react.dev |
| React Router | 8.5.5 | Pages | https://reactrouter.com |
| Three.js | 0.188.0 | 3D | https://threejs.org/docs |
| React Three Fiber | 9.8.2 | Three.js in React | https://r3f.docs.pmnd.rs |
| GSAP + ScrollTrigger | 3.15.1 | Landing scroll story | https://gsap.com/docs |
| Lenis | 1.3.32 | Smooth scroll on the landing page | https://lenis.darkroom.engineering |
| Motion | 15.0.3 | Page and state transitions | https://motion.dev |
| lottie-web | 5.13.0 | Plays Nim's 2D animations | https://github.com/airbnb/lottie-web |
| Phosphor Icons | 2.1.10 | Icons | https://phosphoricons.com |
| pg | 8.23.1 | Postgres client | https://node-postgres.com |
| Vite | 8.4.6 | Dev server and build | https://vite.dev |
| Vitest | 5.1.2 | Tests | https://vitest.dev |
| PGlite | 0.6.4 | In-memory Postgres for tests | https://pglite.dev |
| axe-core | 4.14.1 | Accessibility checks | https://github.com/dequelabs/axe-core |

Considered and left out: **Drei** (no helper was needed once the shaders were custom) and **Rive** (Lottie already covers the 2D animation).

## Tools used while building

| Tool | Result |
| --- | --- |
| LottieFiles Creator (MCP) | Two original Nim animations in `src/assets/lottie` |
| Subframe (MCP) | Theme and "Today" screen design that the app layout follows |
| Subframe Motion (MCP) | Motion guidance, and the animated number adapted in `src/components/ui.tsx` |
| GitHub and Vercel (MCP) | Repository, project and deployment inspection |
| Spline | **Not used.** It was not connected. The 3D work is original Three.js code |
| LottieFiles library | **Not used.** No stock animations were added |

## Data model

One JSON document under `mb_data_v2` in localStorage. Types are in `src/lib/types.ts`, validation and merging in `src/lib/data.ts`.

Other keys: `mb_theme` (shared with v1), `mb_motion`, `mb_owner` (email of the account last synced here), and the read-only v1 keys `mb_moods` and `mb_goals`.

**Score:** 40 x (habits done today / habits) + 60 x (average of the last five moods), where happy = 1, good = 0.8, neutral = 0.6, sad = 0.3 and stressed = 0.2. These weights come from v1. It is a simple formula, not a clinical measure. With no moods there is no score.

## Database

Created on first request from `server/db.ts`: `users`, `sessions`, `vaults`, `rate_limits`, `messages`. Contact messages are read directly in the database (`select * from messages order by created_at desc`).

## Security

- Session token: 32 random bytes in a `__Host-` cookie (HttpOnly, Secure, SameSite=Strict); the database holds only its hash. 30 days.
- Writes need a matching Origin header and JSON content type.
- Limits per address and per account on sign-in, contact and AI replies. Without a database they are kept per server instance, which is weaker.
- Wrong password and unknown email give the same answer and take the same work. Registration does reveal that an email is taken.
- Content Security Policy and other headers are in `vercel.json`.
- Entries on the device are not encrypted at rest, like any browser storage.
- New passwords need 12 characters and some variety. This is checked in the browser, because the server never sees the password.
- Changing the password ends every other session.
- Not included: email verification, and password reset, which cannot exist without the server being able to read entries.

## When things go wrong

- Requests stop after 30 seconds with a message. Sync tries again when the connection returns, or when someone comes back to an open tab.
- If a page fails to load, `src/components/Broken.tsx` explains it and offers a reload. If a new release replaced a file, the page reloads once by itself.
- Table creation tries again if two first visitors arrive together.

## 3D performance

Scenes load on demand, cap pixel density at 1.75, and stop drawing when off screen, when the tab is hidden or when movement is off. Without WebGL a flat version is shown. The 3D library is about 246 kB compressed and is the largest download.

## Accessibility

Movement follows the system setting and can be changed in Settings. 3D is decorative: every choice is also a real button, and the chart has arrow-key reading and a table.

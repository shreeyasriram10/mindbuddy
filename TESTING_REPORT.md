# Testing report

Run on 26 December 2026, on the `feat/sign-in-and-sources` branch, on Linux with Node 22 and Chrome (software-rendered 3D).

| Check | Result |
| --- | --- |
| Type check and production build | Pass |
| Unit and API tests (`npm test`) | 45 of 45 pass |
| Browser run on a real Postgres (`tests/e2e/run.py`) | 76 of 76 pass |
| `npm audit` | No known vulnerabilities |

## What the browser run covers

- The mood picker on the landing page changes the weather
- v1 link, moods, goal and theme carry over, and v1 storage is left alone
- Mood, tag, note, habit, journal and saved thoughts persist after a reload; undo works
- Breathing and meditation run and close
- Help numbers appear at once for a crisis message
- Insights match the entries made
- Sign up and sign in: form checks, show password, wrong password, staying signed in, two-device sync in both directions
- Password change (signs out other devices), both kinds of sign out, and account deletion
- Signing in on a device that holds someone else's entries asks before mixing them
- Sign up says so when accounts are off, and recovers when the server comes back
- A page that fails to load shows a message instead of a blank screen
- Nothing scrolls sideways on 13 pages at 320, 390, 768 and 1024 px
- Backup, erase, restore
- Contact form reaches the database
- axe-core (WCAG 2.2 A and AA rules) finds nothing on 14 pages in light and dark. Automated checks find only some problems

## Problems found and fixed on the way

- A crisis message sent while Nim was replying was held back. It now always goes first.
- Chart colours for neutral and sad were too alike. They were changed and checked with a colour-vision validator.
- On phones, Today scrolled sideways for new users, and on 320 px screens the home page headline sat on the globe.
- Signing in with a different account quietly mixed two people's entries.
- A failed page download left a blank screen, requests could wait forever, and sync did not restart after being offline.
- Two first visitors at once could make table creation fail.
- On phones, controls sat under the tab bar and chart labels were too small.

## Not tested

- AI replies with a real model. On a Vercel preview the gateway answered that the account needs a card first, and the app fell back to Nim's own reply as designed.
- A full sign up on the live site. The live server reaches its Neon database, shows the forms and refuses a made-up account. The whole account flow was tested on a real Postgres locally.
- Real phones, Safari and Firefox. Phone layouts were checked at 320 and 390 px in Chrome.
- Frame rate on a real graphics card.
- A screen reader used by a person.

# Testing report

Run on 26 December 2026, on the `feat/immersive-3d-upgrade` branch, on Linux with Node 22 and Chrome (software-rendered 3D).

| Check | Result |
| --- | --- |
| Type check and production build | Pass |
| Unit and API tests (`npm test`) | 41 of 41 pass |
| Browser run on a real Postgres (`tests/e2e/run.py`) | 53 of 53 pass |
| `npm audit` | No known vulnerabilities |

## What the browser run covers

- The mood picker on the landing page changes the weather
- v1 link, moods, goal and theme carry over, and v1 storage is left alone
- Mood, tag, note, habit, journal and saved thoughts persist after a reload; undo works
- Breathing and meditation run and close
- Help numbers appear at once for a crisis message
- Insights match the entries made
- Account creation, wrong password, two-device sync in both directions, account deletion
- Backup, erase, restore
- Contact form reaches the database
- axe-core (WCAG 2.2 A and AA rules) finds nothing on 11 pages in light and dark. Automated checks find only some problems

## Problems found and fixed on the way

- A crisis message sent while Nim was replying was held back. It now always goes first.
- Chart colours for neutral and sad were too alike. They were changed and checked with a colour-vision validator.
- On phones, controls sat under the tab bar and chart labels were too small.

## Not tested

- AI replies with a real model. The gateway call is tested against a stand-in, including failures.
- Real phones, Safari and Firefox. Phone layouts were checked at 390 px in Chrome.
- Frame rate on a real graphics card.
- A screen reader used by a person.

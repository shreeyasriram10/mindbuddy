# MindBuddy

So, how are you really? MindBuddy lets you answer that as weather. Pick a sky, watch it change inside a little glass world, and let Nim the cloud keep you company.

![MindBuddy landing page](public/og.jpg)

**Live site:** https://mindbuddy-pi.vercel.app/

MindBuddy is a self-care tool, not medical care. In India, call Tele-MANAS on **14416** for mental health support at any hour, or **112** in an emergency.

## What it does

| Page | What you can do |
| --- | --- |
| Today | Pick a mood as weather in an interactive 3D globe, add tags and a note, see your week as weather, tick off little things, and watch your score rise like a sun |
| Breathe | Follow Nim through five rhythms for 1, 3 or 5 minutes |
| Meditate | Sit in four 3D places with live sound and quiet guidance, for 2 to 20 minutes |
| Journal | Write with prompts, autosave, search, delete with undo |
| Talk to Nim | On-device replies written in advance, optional AI replies, and helplines shown at once when a message suggests danger |
| Insights | Daily mood chart, distribution and habit comparison, all counted from your own entries |
| Learn | Twelve short guides with named sources |
| Sign up and Sign in | Optional account for encrypted sync between devices. Show or hide the password, clear messages when something's wrong |
| Settings | Light and dark, movement on or off, backup and restore, sync, password change, sign out, account deletion |
| Sources | Where the advice, helplines, tools and licences come from |

Everything works without an account and is saved in the browser. People who used MindBuddy v1 keep their moods, goals and theme.

## Run it

Needs Node 22 or newer.

```bash
git clone https://github.com/shreeyasriram10/mindbuddy.git
cd mindbuddy
npm install
npm run dev      # http://localhost:5173, API included
npm test         # unit and API tests
npm run build    # type check and production build
```

## Optional features

Copy `.env.example` to `.env`, or add these in Vercel under Project Settings, Environment Variables, then redeploy.

| Variable | Turns on |
| --- | --- |
| `DATABASE_URL` or `POSTGRES_URL` | Accounts, encrypted sync, contact form delivery, shared rate limits. Any Postgres. Tables are created on first use |
| `COMPANION_MODEL` | AI replies through Vercel AI Gateway, for example `anthropic/claude-haiku-5.5`. Uses paid credits, and Vercel needs a card on the account first, even for its free credit |
| `AI_GATEWAY_API_KEY` | Only needed outside Vercel, or if OIDC is off |
| `COMPANION_DAILY_LIMIT` | Total AI replies a day, 200 by default |

The live site already has its database. To set up your own copy in Vercel: open the project, go to Storage, create a Neon Postgres database on the free plan, connect it to the project, then redeploy. Vercel adds `DATABASE_URL` by itself.

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Technical documentation](TECHNICAL_DOCUMENTATION.md)
- [API inventory](API_INVENTORY.md)
- [Testing report](TESTING_REPORT.md)
- [Sources and licences](SOURCES.md)

The original single-page version is kept in [`legacy/v1`](legacy/v1).

## Author

Designed and built by [Shreeya S](https://github.com/shreeyasriram10), with help from AI tools.

License: [MIT](LICENSE).

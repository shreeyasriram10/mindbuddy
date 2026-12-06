# MindBuddy

A lightweight mental-wellness companion page: log your mood, tick off daily self-care goals and follow a guided breathing exercise. Plain HTML, CSS and JavaScript, with data stored only in your browser.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)

**Live demo:** https://mindbuddy-pi.vercel.app/

## What it does

- **Mood check-in:** pick one of five moods (happy, good, neutral, sad, stressed) and get a short supportive message. Entries are saved to `localStorage` and the last 8 are listed
- **Daily goals:** checklist with a progress bar; state persists between visits
- **Wellness score:** a simple formula combining goal completion (40%) and your last five moods (60%)
- **Mood analytics:** most frequent mood, distribution bars and a 7-day activity chart
- **Self-care tools:** random affirmations, wellness tips and a 4-second inhale / hold / exhale breathing guide
- **Resources and crisis card:** static self-help topics, plus a "Get Help" modal
- **Contact form:** client-side validation only. Messages are not sent anywhere
- Dark mode toggle, mobile nav, scroll reveal and a back-to-top button

MindBuddy is a self-care aid, not a medical or crisis service.

## Run locally

No dependencies and no build step:

```bash
git clone https://github.com/shreeyasriram10/mindbuddy.git
cd mindbuddy
python3 -m http.server 8000   # or just open index.html
```

## Files

```
index.html   # page sections and modal
style.css    # light/dark theme and layout
script.js    # mood tracking, goals, analytics, breathing, form validation
```

## Ideas for later

- Show India-specific helplines (112, Tele-MANAS 14416) in the crisis modal
- Journaling with export, and reminders
- Charts with labelled days

## Author

Built by [Shreeya S](https://github.com/shreeyasriram10).

License: not yet specified.

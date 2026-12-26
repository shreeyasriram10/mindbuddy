import { Link } from 'react-router'
import { usePageTitle } from '../components/ui'
const TITLE = { privacy: 'Privacy', terms: 'Terms', missing: "Nothing here but sky" }
export default function Legal({ page }: { page: keyof typeof TITLE }) {
  usePageTitle(TITLE[page])
  return (
    <main id="main" className="article" style={{ margin: 'auto', padding: '40px 20px 80px' }}><Link className="brand" to="/"><img src="/icon.svg" alt="" />MindBuddy</Link><h1>{TITLE[page]}</h1>
      {page === 'missing' && <><p>That page has moved, or it was never here. Happens to all of us.</p><Link className="btn" style={{ justifySelf: 'start' }} to="/app">Take me back</Link></>}
      {page === 'privacy' && <div className="stack"><p>The short version: what you write stays on your device, there are no ads, and nobody's tracking you. Here's the longer version.</p>
        <h2>What's on your device</h2><p>Your check-ins, habits, journal pages and sessions are saved in your browser. If someone else uses the same browser, they could read them. You can download everything or wipe it any time, in Settings.</p>
        <h2>If you make an account</h2><p>We keep your email, a scrambled version of a sign-in key made from your password, and a locked copy of your entries. The key that unlocks them never leaves your devices, so we can't read them, and we can't reset your password. Delete your account and all of that goes too. We use one cookie, just to keep you signed in for 30 days.</p>
        <h2>If you switch on AI replies</h2><p>Your last few messages in that chat go to an AI model through Vercel AI Gateway, so it can write back. We don't save them. It's off until you turn it on.</p>
        <h2>If you send me a message</h2><p>Your name, email and message are stored so I can write back.</p>
        <h2>Stopping spam</h2><p>To block people from hammering the site, we keep a scrambled form of your internet address for a short while, with a counter next to it.</p></div>}
      {page === 'terms' && <div className="stack"><p>MindBuddy is a free student project by Shreeya S. I can't promise it'll always be online or bug-free, but I hope it helps.</p><h2>It isn't medical care</h2><p>Nothing here can diagnose or treat anything, and Nim isn't a person. For medical advice, please see a professional. In an emergency in India, call 112. To talk to someone about how you're feeling, any time of day, call Tele-MANAS on 14416.</p><h2>What I'd ask of you</h2><p>If there's something here you'd hate to lose, download a backup. And please be kind when you use the contact form.</p><p>The code is open source under the MIT licence, so have a look around.</p></div>}
    </main>
  )
}

import { Link } from 'react-router'
import { usePageTitle } from '../components/ui'
const TITLE = { privacy: 'Privacy', terms: 'Terms', missing: 'There is nothing here but sky' }
export default function Legal({ page }: { page: keyof typeof TITLE }) {
  usePageTitle(TITLE[page])
  return (
    <main id="main" className="article" style={{ margin: 'auto', padding: '40px 20px 80px' }}><Link className="brand" to="/"><img src="/icon.svg" alt="" />MindBuddy</Link><h1>{TITLE[page]}</h1>
      {page === 'missing' && <><p>The page you were looking for has moved or never existed.</p><Link className="btn" style={{ justifySelf: 'start' }} to="/app">Go to today</Link></>}
      {page === 'privacy' && <div className="stack"><p>MindBuddy keeps your entries in your own browser. There are no adverts, no trackers and no analytics cookies.</p>
        <h2>On this device</h2><p>Check-ins, habits, journal entries and sessions are saved in your browser's storage. Anyone who can use this browser profile can read them. You can download or erase everything in Settings.</p>
        <h2>If you create an account</h2><p>We store your email address, a scrambled form of a sign-in key made from your password, and an encrypted copy of your entries. The key that opens the entries never leaves your devices, so we cannot read them or reset your password. Deleting your account deletes all of it. One sign-in cookie keeps you signed in for 30 days.</p>
        <h2>If you turn on AI replies</h2><p>The last few messages of that chat are sent to an AI model through Vercel AI Gateway to write a reply. MindBuddy does not save them. AI replies are off until you turn them on, and are only offered where the site owner has set them up.</p>
        <h2>If you use the contact form</h2><p>Your name, email and message are stored so they can be answered.</p>
        <h2>Limits on repeated requests</h2><p>To stop abuse, a scrambled form of your internet address is kept for a short time with a counter.</p></div>}
      {page === 'terms' && <div className="stack"><p>MindBuddy is a self-care tool made by Shreeya S as a student project. It is free and comes as it is, without a guarantee that it will always be available.</p><h2>It is not medical care</h2><p>Nothing here diagnoses or treats a condition, and Nim is software. For medical advice, talk to a qualified professional. In an emergency in India, call 112. For mental health support at any hour, call Tele-MANAS on 14416.</p><h2>Your part</h2><p>Keep a backup of anything you would be sad to lose. Use the contact form and Nim respectfully.</p><p>The code is open source under the MIT licence.</p></div>}
    </main>
  )
}

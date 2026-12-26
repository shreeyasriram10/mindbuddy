import { Link } from 'react-router'
import { usePageTitle } from '../components/ui'
import { BUILT_WITH, HEALTH, HELPLINES, type Credit } from '../content/credits'
const List = ({ items }: { items: Credit[] }) => <ul className="credits">{items.map(c => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer">{c.name}</a><p className="quiet">{c.note}</p></li>)}</ul>
export default function Sources() {
  usePageTitle('Sources')
  return (
    <main id="main" className="article plain-page"><Link className="brand" to="/"><img src="/icon.svg" alt="" />MindBuddy</Link>
      <header className="stack"><h1>Where all this comes from</h1><p style={{ fontSize: '1.15rem' }}>We didn't make up the advice. It's rewritten in plain words from the places below, so please go and read the originals. A doctor hasn't checked our version.</p></header>
      <section className="stack"><h2>The advice</h2><List items={HEALTH} /></section>
      <section className="stack"><h2>The helpline numbers</h2><List items={HELPLINES} /></section>
      <section className="stack"><h2>Made for MindBuddy</h2><p>Nim, the globe, the four places and every sound were made from scratch for this app. No stock pictures, no recordings.</p></section>
      <section className="stack"><h2>What it's built with</h2><List items={BUILT_WITH} /></section>
      <div className="row"><Link className="btn" to="/app">Open MindBuddy</Link><a className="btn soft" href="https://github.com/shreeyasriram10/mindbuddy" target="_blank" rel="noreferrer">See the code</a></div>
    </main>
  )
}

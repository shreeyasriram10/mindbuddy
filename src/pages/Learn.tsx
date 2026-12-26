import { Link } from 'react-router'
import { SkyIcon } from '../components/Sky'
import { usePageTitle } from '../components/ui'
import { ACTIVITIES, GUIDES } from '../content/learn'
export default function Learn() {
  usePageTitle('Learn')
  return <><header><h1>What's going on today?</h1><p className="quiet">Pick the one that sounds like you. They're all short, and <Link to="/sources">none of it is made up</Link>.</p></header>
    <div className="tiles">{GUIDES.map((g, i) => <Link key={g.slug} className={`tile ${i === 0 || i === 3 ? 'wide' : ''}`} data-mood={g.sky} to={`/app/learn/${g.slug}`}><SkyIcon mood={g.sky} size={i === 0 || i === 3 ? 92 : 64} /><h2>{g.title}</h2><p>{g.summary}</p></Link>)}</div>
    <section className="panel stack" style={{ gap: 8 }}><h2>Or just do something nice for yourself</h2><div className="guides">{ACTIVITIES.map(g => <Link key={g.slug} className="guide" to={`/app/learn/${g.slug}`}><h3>{g.title}</h3><p className="quiet">{g.summary}</p></Link>)}</div></section></>
}

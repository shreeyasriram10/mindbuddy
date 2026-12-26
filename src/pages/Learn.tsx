import { Link } from 'react-router'
import { usePageTitle } from '../components/ui'
import { ACTIVITIES, GUIDES, type Article } from '../content/learn'
const List = ({ items }: { items: Article[] }) => <div className="guides">{items.map(g => <Link key={g.slug} className="guide" to={`/app/learn/${g.slug}`}><h3>{g.title}</h3><p className="quiet">{g.summary}</p></Link>)}</div>
export default function Learn() {
  usePageTitle('Learn')
  return <><header><h1>Learn</h1><p className="quiet">Short reads you can use in the next five minutes. Each one names its sources.</p></header><section className="panel stack" style={{ gap: 8 }}><h2>When something is hard</h2><List items={GUIDES} /></section><section className="panel stack" style={{ gap: 8 }}><h2>Things that help on ordinary days</h2><List items={ACTIVITIES} /></section></>
}

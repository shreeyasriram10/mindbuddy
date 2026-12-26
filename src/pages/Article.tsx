import { ArrowLeftIcon } from '@phosphor-icons/react'
import { Link, useParams } from 'react-router'
import { SkyIcon } from '../components/Sky'
import { say, usePageTitle } from '../components/ui'
import { ACTIVITIES, ALL_ARTICLES } from '../content/learn'
import { dayKey, markKey } from '../lib/data'
import { actions, useData } from '../lib/store'
export default function Article() {
  const a = ALL_ARTICLES.find(x => x.slug === useParams().slug); const data = useData(); usePageTitle(a?.title ?? 'Not found')
  if (!a) return <header><h1>We couldn't find that one</h1><Link className="link" to="/app/learn">See all the guides</Link></header>
  const habit = data.habits.find(h => h.name === a.habit); const done = !!habit && !!data.marks[markKey(dayKey(), habit.id)]?.done; const ordered = !ACTIVITIES.includes(a)
  return (
    <article className="article"><header className="article-top" data-mood={a.sky}><Link className="link" to="/app/learn"><ArrowLeftIcon weight="bold" />All guides</Link><SkyIcon mood={a.sky} size={96} /><h1>{a.title}</h1><p>{a.intro}</p></header>
      <ol className={ordered ? '' : 'plain'}>{a.steps.map(s => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
      {a.note && <p className="notice">{a.note}</p>}
      <div className="row">{a.action && <Link className="btn" to={a.action.to}>{a.action.label}</Link>}{a.habit && (habit ? <button className="btn" disabled={done} onClick={() => { actions.toggleHabit(habit.id); say('Nice, ticked off for today') }}>{done ? 'Done for today' : 'I did this today'}</button> : <button className="btn" onClick={() => { actions.addHabit(a.habit!); say("Added. It's on your Today page.") }}>Add it to my little things</button>)}</div>
      <footer className="small quiet stack" style={{ gap: 6 }}><p>We wrote this using the sources below. It's general advice, so if something's really bothering you, a doctor or counsellor will always know more than an app.</p><ul>{a.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></li>)}</ul></footer>
    </article>
  )
}

import { Link, useParams } from 'react-router'
import { say, usePageTitle } from '../components/ui'
import { ALL_ARTICLES } from '../content/learn'
import { dayKey, markKey } from '../lib/data'
import { actions, useData } from '../lib/store'
export default function Article() {
  const a = ALL_ARTICLES.find(x => x.slug === useParams().slug); const data = useData(); usePageTitle(a?.title ?? 'Not found')
  if (!a) return <header><h1>That page is not here</h1><Link className="link" to="/app/learn">See everything in Learn</Link></header>
  const habit = data.habits.find(h => h.name === a.habit); const done = !!habit && !!data.marks[markKey(dayKey(), habit.id)]?.done
  return (
    <article className="article"><header className="stack" style={{ gap: 10 }}><Link className="link" to="/app/learn" style={{ justifySelf: 'start' }}>Back to Learn</Link><h1>{a.title}</h1><p style={{ fontSize: '1.2rem' }}>{a.intro}</p></header>
      <ol>{a.steps.map(s => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
      {a.note && <p className="notice">{a.note}</p>}
      <div className="row">{a.action && <Link className="btn" to={a.action.to}>{a.action.label}</Link>}{a.habit && (habit ? <button className="btn" disabled={done} onClick={() => { actions.toggleHabit(habit.id); say('Ticked off for today') }}>{done ? 'Done today' : 'Mark done today'}</button> : <button className="btn" onClick={() => { actions.addHabit(a.habit!); say('Added to your habits') }}>Add to my habits</button>)}</div>
      <footer className="small quiet stack" style={{ gap: 6 }}><p>General self-care information, written for MindBuddy using these sources. It does not replace care from a professional.</p><ul>{a.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></li>)}</ul></footer>
    </article>
  )
}

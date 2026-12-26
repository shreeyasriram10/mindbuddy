import { BookOpenIcon, ChartLineIcon, ChatCircleIcon, FlowerLotusIcon, GearIcon, LifebuoyIcon, NotebookIcon, SignOutIcon, SunHorizonIcon, UserCircleIcon, WindIcon } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { Suspense } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useCloud } from '../lib/cloud'
import { dayKey } from '../lib/data'
import { useMotionOn } from '../lib/motion'
import { useData } from '../lib/store'
import { askSignOut, Loader, showHelp } from './ui'

const NAV = [
  { to: '/app', label: 'Today', Icon: SunHorizonIcon }, { to: '/app/breathe', label: 'Breathe', Icon: WindIcon }, { to: '/app/meditate', label: 'Meditate', Icon: FlowerLotusIcon },
  { to: '/app/journal', label: 'Journal', Icon: NotebookIcon }, { to: '/app/talk', label: 'Talk to Nim', Icon: ChatCircleIcon }, { to: '/app/insights', label: 'Insights', Icon: ChartLineIcon }, { to: '/app/learn', label: 'Learn', Icon: BookOpenIcon },
]
const TABS = [NAV[0], NAV[1], NAV[3], NAV[4], NAV[5]]
const Brand = () => <Link to="/" className="brand"><img src="/icon.svg" alt="" />MindBuddy</Link>
function Me({ small }: { small?: boolean }) {
  const { email } = useCloud()
  if (small) return <Link className="icon-btn" to={email ? '/app/settings' : '/signin'} aria-label={email ? `Signed in as ${email}` : 'Sign in'}><UserCircleIcon size={24} weight={email ? 'fill' : 'regular'} /></Link>
  if (!email) return <Link className="nav" to="/signin"><UserCircleIcon size={21} />Sign in</Link>
  return <div className="me"><Link className="nav" to="/app/settings" title={email}><UserCircleIcon size={21} weight="fill" style={{ flex: 'none' }} /><span className="cut">{email}</span></Link><button className="icon-btn" aria-label="Sign out" title="Sign out" onClick={askSignOut}><SignOutIcon size={20} /></button></div>
}
const Help = () => <button className="help-btn" onClick={showHelp}><LifebuoyIcon size={20} weight="bold" />I need help</button>

export function Shell() {
  const { pathname } = useLocation(); const motionOn = useMotionOn(); const { moods } = useData(); const last = moods.at(-1)
  // The whole app sits under today's sky.
  const sky = last && dayKey(last.t) === dayKey() ? last.m : 'neutral'
  return (
    <div className="under" data-mood={sky}><div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <nav className="side" aria-label="Main"><Brand />
        {NAV.map(({ to, label, Icon }) => <NavLink key={to} to={to} end={to === '/app'} className="nav"><Icon size={21} />{label}</NavLink>)}
        <div className="foot"><Me /><NavLink to="/app/settings" className="nav"><GearIcon size={21} />Settings</NavLink><Help /></div>
      </nav>
      <div className="topbar"><Brand /><div className="row" style={{ gap: 4 }}>
        <Me small /><Link className="icon-btn" to="/app/meditate" aria-label="Meditate"><FlowerLotusIcon size={22} /></Link><Link className="icon-btn" to="/app/learn" aria-label="Learn"><BookOpenIcon size={22} /></Link><Link className="icon-btn" to="/app/settings" aria-label="Settings"><GearIcon size={22} /></Link>
        <button className="icon-btn" style={{ color: 'var(--alert)' }} onClick={showHelp} aria-label="I need help"><LifebuoyIcon size={24} weight="bold" /></button></div></div>
      <motion.main id="main" tabIndex={-1} key={pathname} className="view" style={{ outline: 'none' }} initial={motionOn ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
        <Suspense fallback={<Loader />}><Outlet /></Suspense>
      </motion.main>
      <nav className="tabs" aria-label="Main">{TABS.map(({ to, label, Icon }) => <NavLink key={to} to={to} end={to === '/app'}><Icon size={23} />{label.split(' ')[0]}</NavLink>)}</nav>
    </div></div>
  )
}

import { Component, type ReactNode } from 'react'
import { showHelp } from './ui'

/** Catches a page that failed to draw or download, so nobody is left with a blank screen. */
export class Broken extends Component<{ at: string; children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidUpdate(before: { at: string }) { if (this.state.broken && before.at !== this.props.at) this.setState({ broken: false }) }
  render() {
    if (!this.state.broken) return this.props.children
    return <main id="main" className="article plain-page"><div className="stack" role="alert"><h1>Well, that page tripped over</h1><p>What you've written is safe on this device. Loading the page again usually fixes it.</p></div>
      <div className="row"><button className="btn" onClick={() => location.reload()}>Load it again</button><a className="btn soft" href="/app">Back to Today</a><button className="help-btn" onClick={showHelp}>I need help</button></div></main>
  }
}

import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { Mark } from './Logo.tsx'

type Props = { children: ReactNode }
type State = { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="stage">
        <div className="boot problem">
          <Mark size={72} />
          <h1>Authenticator needs a reload</h1>
          <p>Something went wrong on this screen. Your saved codes were not erased.</p>
          <div className="problem-actions">
            <button type="button" className="btn primary" onClick={() => location.reload()}>
              Reload
            </button>
          </div>
        </div>
      </div>
    )
  }
}

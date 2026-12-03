import type { IconName } from './Icons.tsx'
import { Icon } from './Icons.tsx'
import { Mark } from './Logo.tsx'

type Destination = 'home' | 'transfer' | 'how' | 'settings' | 'help'

type DrawerProps = {
  open: boolean
  current: Destination
  count: number
  onClose: () => void
  onNavigate: (destination: Destination) => void
}

const items: { id: Destination; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Codes', icon: 'codes' },
  { id: 'transfer', label: 'Transfer codes', icon: 'transfer' },
  { id: 'how', label: 'How it works', icon: 'help' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'help', label: 'Help & feedback', icon: 'feedback' },
]

export function Drawer({ open, current, count, onClose, onNavigate }: DrawerProps) {
  if (!open) return null
  return (
    <div className="drawer-scrim" onMouseDown={onClose}>
      <nav className="drawer" aria-label="Main" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="brand" onClick={() => onNavigate('home')}>
          <Mark size={36} />
          <strong>Authenticator</strong>
        </button>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={current === item.id ? 'nav-btn glass-hit active' : 'nav-btn glass-hit'}
            onClick={() => onNavigate(item.id)}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
        <div className="spacer" />
        <div className="device-card">
          <Icon name="lock" />
          <div>
            <strong>This browser</strong>
            <p>
              {count === 1 ? '1 account' : `${count} accounts`} stored only on this device.
            </p>
          </div>
        </div>
      </nav>
    </div>
  )
}

export function Sidebar({
  current,
  count,
  onNavigate,
}: {
  current: Destination
  count: number
  onNavigate: (destination: Destination) => void
}) {
  return (
    <aside className="sidebar">
      <button type="button" className="brand" onClick={() => onNavigate('home')}>
        <Mark size={36} />
        <strong>Authenticator</strong>
      </button>
      <nav aria-label="Main">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={current === item.id ? 'nav-btn glass-hit active' : 'nav-btn glass-hit'}
            onClick={() => onNavigate(item.id)}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="spacer" />
      <div className="device-card">
        <Icon name="cloud" />
        <div>
          <strong>This browser</strong>
          <p>
            {count === 1 ? '1 account stays here.' : `${count} accounts stay here.`} Nothing is uploaded.
          </p>
        </div>
      </div>
    </aside>
  )
}

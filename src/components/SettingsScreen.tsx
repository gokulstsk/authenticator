import type { LockTimeout, Settings } from '../lib/types.ts'
import { Icon } from './Icons.tsx'

const TIMEOUTS: { id: LockTimeout; label: string; help: string }[] = [
  { id: 'immediate', label: 'Immediately', help: 'Lock as soon as you leave' },
  { id: '10s', label: 'After 10 seconds', help: 'Brief app switches stay unlocked' },
  { id: '1m', label: 'After 1 minute', help: '' },
  { id: '10m', label: 'After 10 minutes', help: '' },
]

type SettingsScreenProps = {
  settings: Settings
  onBack: () => void
  onPrivacy: (enabled: boolean) => void
  onChangePin: () => void
  onTimeout: (timeout: LockTimeout) => void
  onTransfer: () => void
  glassTint: number
  onGlassTint: (value: number) => void
}

export function SettingsScreen({
  settings,
  onBack,
  onPrivacy,
  onChangePin,
  onTimeout,
  onTransfer,
  glassTint,
  onGlassTint,
}: SettingsScreenProps) {
  return (
    <section className="screen">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Back" onClick={onBack}>
          <Icon name="back" />
        </button>
        <h1>Settings</h1>
      </header>
      <div className="screen-body">
        <section className="group">
          <h2>Liquid Glass</h2>
          <div className="card">
            <div className="setting">
              <div className="grow">
                <div className="setting-title">Appearance</div>
                <div className="setting-help">
                  Clear keeps the surface thin. Tinted makes it more solid so text stays easy to read.
                </div>
              </div>
            </div>
            <label className="glass-slider">
              <span>Clear</span>
              <input
                type="range"
                min={0}
                max={100}
                value={glassTint}
                aria-label="Liquid Glass tint"
                onChange={(event) => onGlassTint(Number(event.target.value))}
              />
              <span>Tinted</span>
            </label>
          </div>
        </section>
        <section className="group">
          <h2>Privacy screen</h2>
          <div className="card">
            <div className="setting">
              <div className="grow">
                <div className="setting-title">Require a PIN</div>
                <div className="setting-help">
                  Hide your codes when you leave this tab. The PIN is a screen lock. Forgetting it means these codes cannot be opened again.
                </div>
              </div>
              <Switch checked={settings.privacyEnabled} label="Require a PIN" onChange={onPrivacy} />
            </div>
            {settings.privacyEnabled ? (
              <button type="button" className="setting" onClick={onChangePin}>
                <div className="grow">
                  <div className="setting-title">Change PIN</div>
                </div>
                <span className="chevron">
                  <Icon name="back" />
                </span>
              </button>
            ) : null}
          </div>
        </section>
        {settings.privacyEnabled ? (
          <section className="group">
            <h2>Require unlock</h2>
            <div className="card">
              {TIMEOUTS.map((item) => (
                <button key={item.id} type="button" className="setting" onClick={() => onTimeout(item.id)}>
                  <div className="grow">
                    <div className="setting-title">{item.label}</div>
                    {item.help ? <div className="setting-help">{item.help}</div> : null}
                  </div>
                  {settings.lockTimeout === item.id ? (
                    <span className="check">
                      <Icon name="check" />
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </section>
        ) : null}
        <section className="group">
          <h2>Backup</h2>
          <div className="card">
            <button type="button" className="setting" onClick={onTransfer}>
              <div className="grow">
                <div className="setting-title">Transfer codes</div>
                <div className="setting-help">Export a backup or move accounts with QR codes.</div>
              </div>
              <Icon name="transfer" />
            </button>
          </div>
        </section>
        <section className="group">
          <h2>About</h2>
          <div className="card about">
            <p>
              Authenticator creates standard time-based verification codes in this browser. Secrets stay on this device and are not sent to a server.
            </p>
            <p>This is an unofficial replica and is not affiliated with Google.</p>
          </div>
        </section>
      </div>
    </section>
  )
}

function Switch({ checked, label, onChange }: { checked: boolean; label: string; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={checked ? 'switch on' : 'switch'}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  )
}

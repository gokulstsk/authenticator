import { Icon } from './Icons.tsx'

export function HowItWorks({ onBack, onAdd }: { onBack: () => void; onAdd: () => void }) {
  return (
    <section className="screen">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Back" onClick={onBack}>
          <Icon name="back" />
        </button>
        <h1>How it works</h1>
      </header>
      <div className="screen-body">
        <div className="steps">
          <article className="step">
            <div className="num">1</div>
            <div>
              <h3>Add an account</h3>
              <p>Scan the QR code from a site’s security settings, or type the setup key if you don’t have a camera.</p>
            </div>
          </article>
          <article className="step">
            <div className="num">2</div>
            <div>
              <h3>Copy the code</h3>
              <p>When a site asks for a verification code, tap the 6-digit code. It refreshes every 30 seconds.</p>
            </div>
          </article>
          <article className="step">
            <div className="num">3</div>
            <div>
              <h3>Keep a way back in</h3>
              <p>Codes stay in this browser. Export a backup before you clear site data or move to another device.</p>
            </div>
          </article>
        </div>
        <button type="button" className="btn primary" onClick={onAdd}>
          Add an account
        </button>
      </div>
    </section>
  )
}

export function HelpScreen({ onBack }: { onBack: () => void }) {
  return (
    <section className="screen">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Back" onClick={onBack}>
          <Icon name="back" />
        </button>
        <h1>Help & feedback</h1>
      </header>
      <div className="screen-body">
        <div className="card about help-list">
          <p>
            <strong>Copy a code.</strong> Tap it. On a keyboard, press / to search and N to add an account.
          </p>
          <p>
            <strong>Edit or remove.</strong> On a phone, swipe right to edit and left to remove. On a larger screen, use the menu on the row.
          </p>
          <p>
            <strong>Move accounts.</strong> Open an account’s menu, then move it up or pin it to the top.
          </p>
          <p>
            <strong>Codes look wrong.</strong> Check that the phone or computer clock is set automatically. These codes follow the device time.
          </p>
          <p>
            <strong>Camera is blocked.</strong> Enter the setup key, or upload a picture of the QR code from Transfer codes.
          </p>
        </div>
      </div>
    </section>
  )
}

import { useState } from 'react'
import type { FormEvent } from 'react'
import { accountTitle } from '../lib/format.ts'
import type { Account } from '../lib/types.ts'
import { Icon } from './Icons.tsx'

type EditAccountProps = {
  account: Account | undefined
  onBack: () => void
  onSave: (patch: { issuer: string; label: string }) => void
  onDelete: () => void
}

export function EditAccount({ account, onBack, onSave, onDelete }: EditAccountProps) {
  const [issuer, setIssuer] = useState(account?.issuer ?? '')
  const [label, setLabel] = useState(account?.label ?? '')

  if (!account) {
    return (
      <section className="screen">
        <header className="topbar">
          <button type="button" className="icon-btn" aria-label="Back" onClick={onBack}>
            <Icon name="back" />
          </button>
          <h1>Account</h1>
        </header>
        <div className="screen-body">
          <p className="hint">This account is no longer on this device.</p>
        </div>
      </section>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!issuer.trim() && !label.trim()) return
    onSave({ issuer, label })
  }

  return (
    <section className="screen">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Back" onClick={onBack}>
          <Icon name="back" />
        </button>
        <h1>Edit account</h1>
        <button type="submit" form="edit-account" className="btn ghost top-action">
          Save
        </button>
      </header>
      <form id="edit-account" className="screen-body" onSubmit={submit}>
        <div className="form">
          <div className="field">
            <label htmlFor="edit-issuer">Account</label>
            <input id="edit-issuer" value={issuer} maxLength={80} onChange={(event) => setIssuer(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="edit-label">Username</label>
            <input
              id="edit-label"
              value={label}
              maxLength={80}
              placeholder="Email or username"
              onChange={(event) => setLabel(event.target.value)}
            />
          </div>
          <p className="hint">The setup key stays the same. Remove the account if you need to replace it.</p>
          <button type="button" className="btn danger block" onClick={onDelete}>
            Remove {accountTitle(account)}
          </button>
        </div>
      </form>
    </section>
  )
}

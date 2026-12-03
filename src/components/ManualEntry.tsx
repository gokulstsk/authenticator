import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { cycle, draftFromFields, generateCode } from '../lib/otp.ts'
import type { AccountDraft, Algorithm } from '../lib/types.ts'
import { formatCode } from '../lib/format.ts'
import { Icon } from './Icons.tsx'

type ManualEntryProps = {
  onBack: () => void
  onAdd: (draft: AccountDraft) => void
}

export function ManualEntry({ onBack, onAdd }: ManualEntryProps) {
  const [issuer, setIssuer] = useState('')
  const [secret, setSecret] = useState('')
  const [advanced, setAdvanced] = useState(false)
  const [algorithm, setAlgorithm] = useState<Algorithm>('SHA1')
  const [digits, setDigits] = useState<6 | 8>(6)
  const [period, setPeriod] = useState(30)
  const [error, setError] = useState<string | null>(null)
  const now = useClock()

  const preview = useMemo(() => {
    try {
      const draft = draftFromFields({ issuer: issuer || 'Preview', secret, algorithm, digits, period })
      return generateCode(draft, now)
    } catch {
      return null
    }
  }, [issuer, secret, algorithm, digits, period, now])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!issuer.trim()) {
      setError('Name this account so you can recognize it.')
      return
    }
    try {
      onAdd(draftFromFields({ issuer, secret, algorithm, digits, period }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That setup key could not be read.')
    }
  }

  const timing = cycle(period || 30, now)
  const parts = preview ? formatCode(preview) : null

  return (
    <section className="screen">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Back" onClick={onBack}>
          <Icon name="back" />
        </button>
        <h1>Enter a setup key</h1>
      </header>
      <form className="screen-body" onSubmit={submit}>
        <div className="form">
          <div className="field">
            <label htmlFor="account-name">Account name</label>
            <input
              id="account-name"
              value={issuer}
              onChange={(event) => {
                setIssuer(event.target.value)
                setError(null)
              }}
              placeholder="Example: Amazon, GitHub"
              autoFocus
              autoComplete="off"
              maxLength={80}
            />
          </div>
          <div className="field">
            <label htmlFor="setup-key">Your key</label>
            <input
              id="setup-key"
              value={secret}
              onChange={(event) => {
                setSecret(event.target.value)
                setError(null)
              }}
              placeholder="The setup key from the website"
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              maxLength={160}
            />
            <p className="hint">Spaces are ignored. This is the secret shown beside the QR code.</p>
            {error ? <p className="error">{error}</p> : null}
          </div>
          <div className="choice">
            <div>
              <strong>Type of key</strong>
              <span>Time based</span>
            </div>
          </div>
          {preview && parts ? (
            <div className={timing.expiring ? 'preview-code is-expiring' : 'preview-code'}>
              <span>Current code</span>
              <strong>
                {parts.lead} {parts.tail}
              </strong>
            </div>
          ) : null}
          <button type="button" className="text-link" onClick={() => setAdvanced((open) => !open)}>
            {advanced ? 'Hide advanced' : 'Advanced'}
          </button>
          {advanced ? (
            <div className="advanced">
              <div className="field">
                <label htmlFor="algorithm">Algorithm</label>
                <select
                  id="algorithm"
                  value={algorithm}
                  onChange={(event) => setAlgorithm(event.target.value as Algorithm)}
                >
                  <option value="SHA1">SHA1</option>
                  <option value="SHA256">SHA256</option>
                  <option value="SHA512">SHA512</option>
                </select>
              </div>
              <div className="split">
                <div className="field">
                  <label htmlFor="digits">Digits</label>
                  <select
                    id="digits"
                    value={digits}
                    onChange={(event) => setDigits(event.target.value === '8' ? 8 : 6)}
                  >
                    <option value="6">6</option>
                    <option value="8">8</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="period">Period (seconds)</label>
                  <input
                    id="period"
                    type="number"
                    min={15}
                    max={120}
                    value={period}
                    onChange={(event) => setPeriod(Number(event.target.value))}
                  />
                </div>
              </div>
            </div>
          ) : null}
          <button type="submit" className="btn primary block" disabled={!issuer.trim() || secret.trim().length < 8}>
            Add
          </button>
        </div>
      </form>
    </section>
  )
}

function useClock(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(id)
  }, [])
  return now
}

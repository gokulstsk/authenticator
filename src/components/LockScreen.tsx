import { useCallback, useEffect, useRef, useState } from 'react'
import { Dialog } from './Dialog.tsx'
import { Icon } from './Icons.tsx'
import { Mark } from './Logo.tsx'

type LockScreenProps = {
  purpose: 'unlock' | 'setup' | 'change'
  onSubmit: (pin: string) => Promise<boolean>
  onCancel?: () => void
  onErase?: () => void
}

export function LockScreen({ purpose, onSubmit, onCancel, onErase }: LockScreenProps) {
  const [step, setStep] = useState<'enter' | 'confirm'>('enter')
  const [first, setFirst] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)
  const [busy, setBusy] = useState(false)
  const [eraseOpen, setEraseOpen] = useState(false)
  const gate = useRef(false)

  const title =
    purpose === 'unlock'
      ? 'Authenticator is locked'
      : step === 'confirm'
        ? 'Confirm your PIN'
        : purpose === 'change'
          ? 'Choose a new PIN'
          : 'Choose a PIN'

  const subtitle =
    purpose === 'unlock'
      ? 'Enter your PIN to see verification codes.'
      : 'Use a 4-digit PIN. If you forget it, codes saved in this browser cannot be recovered.'

  const reject = useCallback((message: string) => {
    setError(message)
    setShake(true)
    window.setTimeout(() => setShake(false), 420)
  }, [])

  const press = useCallback(
    async (digit: string) => {
      if (gate.current || busy || pin.length >= 4) return
      const next = pin + digit
      if (next.length >= 4) gate.current = true
      setPin(next)
      setError('')
      if (next.length < 4) return
      if (purpose !== 'unlock' && step === 'enter') {
        window.setTimeout(() => {
          setFirst(next)
          setPin('')
          setStep('confirm')
          gate.current = false
        }, 120)
        return
      }
      if (purpose !== 'unlock' && next !== first) {
        reject('Those PINs don’t match. Start again.')
        setStep('enter')
        setFirst('')
        setPin('')
        gate.current = false
        return
      }
      setBusy(true)
      const ok = await onSubmit(next)
      setBusy(false)
      if (!ok) {
        reject(purpose === 'unlock' ? 'Wrong PIN' : 'Could not save that PIN.')
        setPin('')
        gate.current = false
      }
    },
    [busy, first, onSubmit, pin, purpose, reject, step],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (eraseOpen) {
        if (event.key === 'Escape') setEraseOpen(false)
        return
      }
      if (event.key === 'Escape' && onCancel) {
        onCancel()
        return
      }
      if (event.key === 'Backspace') {
        event.preventDefault()
        gate.current = false
        setPin((current) => current.slice(0, -1))
        setError('')
        return
      }
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault()
        void press(event.key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [eraseOpen, onCancel, press])

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'spacer', '0', 'delete']

  return (
    <div className="lock">
      <Mark size={64} />
      <h1>{title}</h1>
      <p className="sub">{busy ? 'Checking…' : subtitle}</p>
      <div className={shake ? 'dots shake' : 'dots'} aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <i key={index} className={index < pin.length ? 'filled' : undefined} />
        ))}
      </div>
      <p className="wrong">{error}</p>
      <div className="keypad">
        {keys.map((key) =>
          key === 'spacer' ? (
            <span key="spacer" />
          ) : (
            <button
              key={key}
              type="button"
              className={key === 'delete' ? 'key ghost' : 'key'}
              disabled={busy}
              aria-label={key === 'delete' ? 'Delete digit' : key}
              onClick={() => {
                if (key === 'delete') {
                  gate.current = false
                  setPin((current) => current.slice(0, -1))
                  setError('')
                  return
                }
                void press(key)
              }}
            >
              {key === 'delete' ? <Icon name="back" /> : key}
            </button>
          ),
        )}
      </div>
      {purpose === 'unlock' && onErase ? (
        <button type="button" className="btn ghost" onClick={() => setEraseOpen(true)}>
          Forgot PIN?
        </button>
      ) : null}
      {onCancel ? (
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
      ) : null}
      {eraseOpen && onErase ? (
        <Dialog
          title="Erase codes on this device?"
          body="This permanently removes every account saved in this browser. You will need each site’s setup key to add them again."
          confirmLabel="Erase"
          danger
          onCancel={() => setEraseOpen(false)}
          onConfirm={() => {
            setEraseOpen(false)
            onErase()
          }}
        />
      ) : null}
    </div>
  )
}

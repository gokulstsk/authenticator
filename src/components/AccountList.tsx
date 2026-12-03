import { useEffect, useState } from 'react'
import type { ReactNode, UIEvent } from 'react'
import { filterAccounts } from '../lib/format.ts'
import type { Account } from '../lib/types.ts'
import { AccountRow } from './AccountRow.tsx'
import { Mark } from './Logo.tsx'

type AccountListProps = {
  accounts: Account[]
  query: string
  copiedId: string | null
  flashId: string | null
  wide: boolean
  onCopy: (account: Account) => void
  onEdit: (account: Account) => void
  onDelete: (account: Account) => void
  onMore: (account: Account) => void
  onScan: () => void
  onManual: () => void
  onDemo: () => void
  header: ReactNode
}

export function AccountList({
  accounts,
  query,
  copiedId,
  flashId,
  wide,
  onCopy,
  onEdit,
  onDelete,
  onMore,
  onScan,
  onManual,
  onDemo,
  header,
}: AccountListProps) {
  const now = useNow()
  const visible = filterAccounts(accounts, query)
  const [hint, setHint] = useState(() => localStorage.getItem('authenticator.hint') !== '1')

  function onScroll(event: UIEvent<HTMLDivElement>) {
    document.documentElement.dataset.compact = event.currentTarget.scrollTop > 8 ? 'true' : 'false'
  }

  if (accounts.length === 0) {
    return (
      <div className="list" onScroll={onScroll}>
        {header}
        <div className="empty">
          <div className="hero-mark">
            <Mark size={64} />
          </div>
          <h2>No accounts yet</h2>
          <p>Add an account to get verification codes for signing in. Codes are created on this device.</p>
          <button type="button" className="btn primary block" onClick={onScan}>
            Scan a QR code
          </button>
          <button type="button" className="btn ghost" onClick={onManual}>
            Enter a setup key
          </button>
          <button type="button" className="btn ghost demo" onClick={onDemo}>
            Preview with demo accounts
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="list" onScroll={onScroll}>
      {header}
      {hint && !wide && !query ? (
        <div className="hint-bar">
          <p>Tap a code to copy it. Swipe right to edit, or left to remove.</p>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('authenticator.hint', '1')
              setHint(false)
            }}
          >
            Got it
          </button>
        </div>
      ) : null}
      {visible.length === 0 ? (
        <div className="no-results">
          <p>No accounts match “{query.trim()}”.</p>
        </div>
      ) : (
        <ul>
          {visible.map((account) => (
            <li key={account.id}>
              <AccountRow
                account={account}
                now={now}
                copied={copiedId === account.id}
                flash={flashId === account.id}
                showMore
                onCopy={() => onCopy(account)}
                onEdit={() => onEdit(account)}
                onDelete={() => onDelete(account)}
                onMore={() => onMore(account)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200)
    const onVisibility = () => setNow(Date.now())
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])
  return now
}

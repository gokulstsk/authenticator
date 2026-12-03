import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { accountSubtitle, accountTitle } from '../lib/format.ts'
import { accountToUri, parseImportText } from '../lib/otp.ts'
import { decodeQrFile } from '../lib/qrfile.ts'
import type { Account, AccountDraft } from '../lib/types.ts'
import { Icon } from './Icons.tsx'

type TransferScreenProps = {
  accounts: Account[]
  onBack: () => void
  onScan: () => void
  onImport: (drafts: AccountDraft[], note?: string) => boolean
  onReject: (message: string) => void
  onExport: () => void
}

export function TransferScreen({ accounts, onBack, onScan, onImport, onReject, onExport }: TransferScreenProps) {
  const [cards, setCards] = useState<{ id: string; title: string; subtitle: string; url: string }[]>([])
  const [paste, setPaste] = useState('')
  const backupRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancel = false
    void (async () => {
      const next: { id: string; title: string; subtitle: string; url: string }[] = []
      for (const account of accounts) {
        try {
          const url = await QRCode.toDataURL(accountToUri(account), {
            margin: 1,
            width: 280,
            errorCorrectionLevel: 'M',
            color: { dark: '#1f1f1f', light: '#ffffff' },
          })
          next.push({
            id: account.id,
            title: accountTitle(account),
            subtitle: accountSubtitle(account),
            url,
          })
        } catch {
          // Skip a card if its setup link cannot be drawn.
        }
      }
      if (!cancel) setCards(next)
    })()
    return () => {
      cancel = true
    }
  }, [accounts])

  function takeText(text: string): boolean {
    const parsed = parseImportText(text)
    if (parsed.drafts.length === 0) {
      onReject(parsed.notes[0] ?? 'Nothing to import.')
      return false
    }
    return onImport(parsed.drafts, parsed.notes[0])
  }

  return (
    <section className="screen">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Back" onClick={onBack}>
          <Icon name="back" />
        </button>
        <h1>Transfer codes</h1>
      </header>
      <div className="screen-body">
        <p className="warning">
          A backup file and these QR codes contain your secret keys. Anyone who gets them can generate your verification codes.
        </p>
        <section className="group">
          <h2>Export</h2>
          <div className="btn-row">
            <button type="button" className="btn primary block" onClick={onExport} disabled={accounts.length === 0}>
              Download backup
            </button>
          </div>
        </section>
        <section className="group">
          <h2>Import</h2>
          <div className="btn-row">
            <button type="button" className="btn tonal block" onClick={onScan}>
              Scan a QR code
            </button>
            <button type="button" className="btn tonal block" onClick={() => imageRef.current?.click()}>
              Upload QR image
            </button>
            <button type="button" className="btn tonal block" onClick={() => backupRef.current?.click()}>
              Upload backup file
            </button>
          </div>
          <div className="field">
            <label htmlFor="paste-import">Or paste a setup link or backup</label>
            <textarea
              id="paste-import"
              value={paste}
              onChange={(event) => setPaste(event.target.value)}
              placeholder="otpauth://totp/..."
              spellCheck={false}
            />
          </div>
          <button
            type="button"
            className="btn primary block"
            disabled={!paste.trim()}
            onClick={() => {
              if (takeText(paste)) setPaste('')
            }}
          >
            Import
          </button>
          <input
            ref={backupRef}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              if (file.size > 2_000_000) {
                onReject('That backup is too large.')
                return
              }
              void file.text().then(takeText).catch(() => onReject('That backup could not be read.'))
            }}
          />
          <input
            ref={imageRef}
            className="sr-only"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              void decodeQrFile(file)
                .then(takeText)
                .catch((caught: unknown) =>
                  onReject(caught instanceof Error && caught.message.startsWith('That image') ? caught.message : 'No QR code was found in that image.'),
                )
            }}
          />
        </section>
        {cards.length > 0 ? (
          <section className="group">
            <h2>Scan into another device</h2>
            <div className="qr-grid">
              {cards.map((card) => (
                <article key={card.id} className="qr-card">
                  <img src={card.url} alt={`QR code for ${card.title}`} />
                  <strong>{card.title}</strong>
                  {card.subtitle ? <span>{card.subtitle}</span> : null}
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </section>
  )
}

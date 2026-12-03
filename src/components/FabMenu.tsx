import { ColorPlus, Icon } from './Icons.tsx'

type FabMenuProps = {
  open: boolean
  onToggle: () => void
  onScan: () => void
  onManual: () => void
}

export function FabMenu({ open, onToggle, onScan, onManual }: FabMenuProps) {
  return (
    <>
      {open ? <button type="button" className="fab-scrim" aria-label="Close add menu" onClick={onToggle} /> : null}
      <div className="fab-wrap">
        {open ? (
          <>
            <button type="button" className="fab-action glass-hit" onClick={onScan}>
              <span>Scan a QR code</span>
              <Icon name="qr" />
            </button>
            <button type="button" className="fab-action glass-hit" onClick={onManual}>
              <span>Enter a setup key</span>
              <Icon name="keyboard" />
            </button>
          </>
        ) : null}
        <button
          type="button"
          className="fab glass-hit"
          aria-label={open ? 'Close add menu' : 'Add an account'}
          aria-expanded={open}
          onClick={onToggle}
        >
          {open ? <Icon name="close" /> : <ColorPlus />}
        </button>
      </div>
    </>
  )
}

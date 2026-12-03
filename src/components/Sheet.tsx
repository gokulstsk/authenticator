import type { ReactNode } from 'react'

type SheetProps = {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
}

export function Sheet({ title, subtitle, onClose, children }: SheetProps) {
  return (
    <div className="sheet-scrim" onMouseDown={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="grabber" />
        <div className="sheet-head">
          <strong>{title}</strong>
          {subtitle ? <span>{subtitle}</span> : null}
        </div>
        {children}
      </div>
    </div>
  )
}

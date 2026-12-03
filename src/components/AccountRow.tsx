import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { accountSubtitle, accountTitle, avatarColor, avatarLetter, formatCode } from '../lib/format.ts'
import { cycle, generateCode } from '../lib/otp.ts'
import type { Account } from '../lib/types.ts'
import { Icon } from './Icons.tsx'
import { TimerRing } from './TimerRing.tsx'

type AccountRowProps = {
  account: Account
  now: number
  copied: boolean
  flash: boolean
  showMore: boolean
  onCopy: () => void
  onEdit: () => void
  onDelete: () => void
  onMore: () => void
}

export function AccountRow({
  account,
  now,
  copied,
  flash,
  showMore,
  onCopy,
  onEdit,
  onDelete,
  onMore,
}: AccountRowProps) {
  const [shift, setShift] = useState(0)
  const shiftRef = useRef(0)
  const [dragging, setDragging] = useState(false)
  const origin = useRef<{ x: number; y: number; id: number; dragging: boolean } | null>(null)
  const suppressClick = useRef(false)
  const code = generateCode(account, now)
  const timing = cycle(account.period, now)
  const title = accountTitle(account)
  const subtitle = accountSubtitle(account)
  const parts = code ? formatCode(code) : null

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    origin.current = { x: event.clientX, y: event.clientY, id: event.pointerId, dragging: false }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = origin.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.dragging) {
      if (Math.abs(dx) < 12) return
      if (Math.abs(dy) > Math.abs(dx)) {
        origin.current = null
        return
      }
      start.dragging = true
      setDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const next = Math.max(-120, Math.min(120, dx))
    shiftRef.current = next
    setShift(next)
  }

  function finish(event: ReactPointerEvent<HTMLDivElement>) {
    const start = origin.current
    if (!start || start.id !== event.pointerId) return
    const amount = shiftRef.current
    origin.current = null
    shiftRef.current = 0
    if (amount > 84) {
      suppressClick.current = true
      onEdit()
    } else if (amount < -84) {
      suppressClick.current = true
      onDelete()
    } else if (Math.abs(amount) > 12) {
      suppressClick.current = true
    }
    setDragging(false)
    setShift(0)
  }

  function copyFromRow() {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    if (code) onCopy()
  }

  return (
    <div className="swipe">
      <div className="under edit" aria-hidden="true" style={{ opacity: shift > 8 ? 1 : 0 }}>
        <Icon name="edit" />
        Edit
      </div>
      <div className="under delete" aria-hidden="true" style={{ opacity: shift < -8 ? 1 : 0 }}>
        Remove
        <Icon name="trash" />
      </div>
      <div
        className={flash ? 'account glass-hit flash' : 'account glass-hit'}
        style={{ transform: `translateX(${shift}px)`, transition: dragging ? 'none' : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onClick={copyFromRow}
      >
        <div className="avatar" style={{ background: avatarColor(account) }}>
          {avatarLetter(account)}
        </div>
        <div className="id">
          <div className="issuer">
            <span>{title}</span>
            {account.pinned ? (
              <span className="pin-mark">
                <Icon name="pin" size={14} />
              </span>
            ) : null}
          </div>
          {subtitle ? <div className="label">{subtitle}</div> : null}
        </div>
        <button
          type="button"
          className={timing.expiring ? 'code is-expiring' : copied ? 'code copied' : 'code'}
          onClick={(event) => {
            event.stopPropagation()
            if (code) onCopy()
          }}
          disabled={!code}
          aria-label={code ? `${title} code ${code}. Activate to copy.` : `${title} has an invalid setup key`}
          title={code ? `Refreshes in ${timing.remaining}s` : 'Invalid setup key'}
        >
          {parts ? (
            <span key={code ?? 'bad'}>
              {parts.lead}
              <span className="gap" />
              {parts.tail}
            </span>
          ) : (
            '------'
          )}
        </button>
        <TimerRing
          progress={timing.progress}
          expiring={timing.expiring}
          resetKey={Math.floor(now / ((account.period || 30) * 1000))}
          label={`Refreshes in ${timing.remaining} seconds`}
        />
        {showMore ? (
          <button
            type="button"
            className="icon-btn more"
            aria-label={`Actions for ${title}`}
            onClick={(event) => {
              event.stopPropagation()
              onMore()
            }}
          >
            <Icon name="more" />
          </button>
        ) : null}
      </div>
    </div>
  )
}

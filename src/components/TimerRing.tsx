type TimerRingProps = {
  progress: number
  expiring: boolean
  label: string
  resetKey: number
}

export function TimerRing({ progress, expiring, label, resetKey }: TimerRingProps) {
  const radius = 14
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(1, Math.max(0, progress))

  return (
    <svg className={expiring ? 'ring is-expiring' : 'ring'} viewBox="0 0 36 36" aria-hidden="true">
      <title>{label}</title>
      <circle className="ring-track" cx="18" cy="18" r={radius} />
      <circle
        key={resetKey}
        className="ring-value"
        cx="18"
        cy="18"
        r={radius}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - clamped)}
        transform="rotate(-90 18 18)"
        style={{ transition: 'stroke-dashoffset .2s linear' }}
      />
    </svg>
  )
}

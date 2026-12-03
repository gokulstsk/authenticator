export function Mark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g transform="translate(32 32)">
        <ellipse rx="9" ry="16" cy="-13" fill="#4285F4" transform="rotate(18)" />
        <ellipse rx="9" ry="16" cy="-13" fill="#EA4335" transform="rotate(108)" />
        <ellipse rx="9" ry="16" cy="-13" fill="#FBBC05" transform="rotate(198)" />
        <ellipse rx="9" ry="16" cy="-13" fill="#34A853" transform="rotate(288)" />
      </g>
    </svg>
  )
}

import type { ReactNode } from 'react'

export type IconName =
  | 'menu'
  | 'search'
  | 'close'
  | 'back'
  | 'cloud'
  | 'more'
  | 'qr'
  | 'keyboard'
  | 'edit'
  | 'trash'
  | 'pin'
  | 'settings'
  | 'help'
  | 'feedback'
  | 'transfer'
  | 'download'
  | 'upload'
  | 'flash'
  | 'image'
  | 'check'
  | 'info'
  | 'lock'
  | 'codes'
  | 'up'
  | 'down'
  | 'flip'

const paths: Record<IconName, ReactNode> = {
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="M15 5 8 12l7 7M8 12h12" />,
  cloud: (
    <>
      <path d="M7 18h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.5-1.6A3.5 3.5 0 0 0 7 18Z" />
      <path d="m9 13 6 6M15 13 9 19" />
    </>
  ),
  more: (
    <>
      <circle cx="6" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  qr: (
    <>
      <path d="M4 8V5h3M16 5h3v3M19 16v3h-3M8 19H5v-3" />
      <rect x="8" y="8" width="3" height="3" fill="currentColor" stroke="none" />
      <rect x="13" y="8" width="3" height="3" fill="currentColor" stroke="none" />
      <rect x="8" y="13" width="3" height="3" fill="currentColor" stroke="none" />
      <path d="M13 13h3v3h-2" />
    </>
  ),
  keyboard: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10" />
    </>
  ),
  edit: <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />,
  trash: (
    <>
      <path d="M5 8h14M9 8V5h6v3M8 8l.7 11h6.6L16 8" />
    </>
  ),
  pin: <path d="m12 3 2.2 4.6 5 .7-3.6 3.5.9 5.1L12 14.8 7.5 16.9l.9-5.1L4.8 8.3l5-.7L12 3Z" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M4.8 6.8l1.6 1.6M17.6 15.6l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.8 17.2l1.6-1.6M17.6 8.4l1.6-1.6" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.2 9.2a2.8 2.8 0 1 1 3.6 2.7c-.7.3-1.3.9-1.3 1.6V14" />
      <path d="M12 17h.01" />
    </>
  ),
  feedback: (
    <>
      <path d="M5 6h14v9H8l-3 3V6Z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
  transfer: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
  download: (
    <>
      <path d="M12 4v10" />
      <path d="m8 10 4 4 4-4" />
      <path d="M5 19h14" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V6" />
      <path d="m8 10 4-4 4 4" />
      <path d="M5 19h14" />
    </>
  ),
  flash: <path d="M13 3 6 13h6l-1 8 7-10h-6l1-8Z" />,
  image: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none" />
      <path d="m4 16 4.5-4 3.5 3 2.5-2L20 16" />
    </>
  ),
  check: <path d="m5 12 5 5L20 7" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 8h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V8a4 4 0 0 1 8 0v2" />
    </>
  ),
  codes: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M8 10h2M12 10h4M8 14h8" />
    </>
  ),
  up: <path d="m6 14 6-6 6 6" />,
  down: <path d="m6 10 6 6 6-6" />,
  flip: <path d="M4 8a8 8 0 0 1 14-2l2-2v6h-6l2.2-2.2A6 6 0 0 0 6 8M20 16a8 8 0 0 1-14 2l-2 2v-6h6l-2.2 2.2A6 6 0 0 0 18 16" />,
}

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

export function ColorPlus({ size = 26 }: { size?: number }) {
  return <span className="color-plus" style={{ width: size, height: size }} aria-hidden="true" />
}

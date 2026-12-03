export type Algorithm = 'SHA1' | 'SHA256' | 'SHA512'

export type LockTimeout = 'immediate' | '10s' | '1m' | '10m'

export type Account = {
  id: string
  issuer: string
  label: string
  secret: string
  algorithm: Algorithm
  digits: number
  period: number
  pinned: boolean
  order: number
  createdAt: number
}

export type AccountDraft = {
  issuer: string
  label: string
  secret: string
  algorithm: Algorithm
  digits: number
  period: number
}

export type Settings = {
  privacyEnabled: boolean
  lockTimeout: LockTimeout
}

export const defaultSettings: Settings = {
  privacyEnabled: false,
  lockTimeout: 'immediate',
}

import { Secret, TOTP, URI } from 'otpauth'
import type { Account, AccountDraft, Algorithm } from './types.ts'
import { parseMigrationUri } from './migration.ts'
import { sanitizeAccounts } from './vault.ts'

const ALGORITHMS = new Set<Algorithm>(['SHA1', 'SHA256', 'SHA512'])

export const DEMO_ACCOUNTS: AccountDraft[] = [
  {
    issuer: 'Google',
    label: 'demo@gmail.com',
    secret: 'JBSWY3DPEHPK3PXP',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  },
  {
    issuer: 'GitHub',
    label: 'octocat',
    secret: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  },
  {
    issuer: 'Amazon',
    label: 'demo@amazon.com',
    secret: 'MFRGGZDFMZTWQ2LK',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  },
]

export function normalizeSecret(input: string): string {
  return input.replace(/[\s-]/g, '').replace(/=+$/g, '').toUpperCase()
}

export function normalizeAlgorithm(value: string | undefined): Algorithm {
  const upper = value?.toUpperCase().replaceAll('-', '') ?? 'SHA1'
  if (upper === 'SHA1' || upper === 'SHA256' || upper === 'SHA512') return upper
  return 'SHA1'
}

export function cycle(period: number, now: number): { remaining: number; progress: number; expiring: boolean } {
  const safePeriod = period > 0 ? period : 30
  const span = safePeriod * 1000
  const into = ((now % span) + span) % span
  const remainingMs = span - into || span
  const remaining = Math.ceil(remainingMs / 1000)
  return {
    remaining,
    progress: remainingMs / span,
    expiring: remaining <= 5,
  }
}

export function generateCode(
  account: Pick<Account, 'secret' | 'algorithm' | 'digits' | 'period'>,
  now = Date.now(),
): string | null {
  try {
    const secret = normalizeSecret(account.secret)
    if (!secret) return null
    return TOTP.generate({
      secret,
      algorithm: account.algorithm,
      digits: account.digits,
      period: account.period > 0 ? account.period : 30,
      timestamp: now,
    })
  } catch {
    return null
  }
}

export function accountToUri(account: Pick<Account, 'issuer' | 'label' | 'secret' | 'algorithm' | 'digits' | 'period'>): string {
  const totp = new TOTP({
    issuer: account.issuer,
    label: account.label || account.issuer || 'account',
    algorithm: account.algorithm,
    digits: account.digits,
    period: account.period,
    secret: normalizeSecret(account.secret),
  })
  return totp.toString()
}

export function draftFromFields(input: {
  issuer: string
  label?: string
  secret: string
  algorithm?: Algorithm
  digits?: number
  period?: number
}): AccountDraft {
  const secret = normalizeSecret(input.secret)
  if (!/^[A-Z2-7]+$/.test(secret)) {
    throw new Error('Use the setup key from your provider. Letters A to Z and digits 2 to 7 only.')
  }
  if (secret.length < 8) throw new Error('That setup key is too short.')
  if (secret.length > 128) throw new Error('That setup key is too long.')
  Secret.fromBase32(secret)
  const digits = input.digits === 8 || input.digits === 7 ? input.digits : 6
  const period = clampPeriod(input.period ?? 30)
  return {
    issuer: input.issuer.trim().slice(0, 80),
    label: (input.label ?? '').trim().slice(0, 80),
    secret,
    algorithm: ALGORITHMS.has(input.algorithm ?? 'SHA1') ? (input.algorithm ?? 'SHA1') : 'SHA1',
    digits,
    period,
  }
}

export function parseImportText(text: string): { drafts: AccountDraft[]; notes: string[] } {
  const trimmed = text.trim()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed)
      const records = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? (parsed as { accounts?: unknown }).accounts
          : []
      const drafts = sanitizeAccounts(records).map(toDraft)
      return { drafts, notes: drafts.length ? [] : ['No accounts were found in that backup.'] }
    } catch {
      return { drafts: [], notes: ['That backup could not be read.'] }
    }
  }
  return parseSetupText(trimmed)
}

function toDraft(account: Account): AccountDraft {
  return {
    issuer: account.issuer,
    label: account.label,
    secret: account.secret,
    algorithm: account.algorithm,
    digits: account.digits,
    period: account.period,
  }
}

export function parseSetupText(text: string): { drafts: AccountDraft[]; notes: string[] } {
  const trimmed = text.trim()
  if (!trimmed) return { drafts: [], notes: ['Nothing to import.'] }

  if (trimmed.startsWith('{')) {
    return { drafts: [], notes: ['That looks like a backup file. Upload it from Transfer codes.'] }
  }

  const uris = trimmed.match(/otpauth(?:-migration)?:\/\/\S+/gi)
  if (uris && uris.length > 0) {
    const drafts: AccountDraft[] = []
    const notes: string[] = []
    for (const uri of uris) {
      const parsed = parseOne(uri)
      drafts.push(...parsed.drafts)
      notes.push(...parsed.notes)
    }
    if (drafts.length === 0 && notes.length === 0) notes.push('No time-based accounts were found.')
    return { drafts, notes }
  }

  return { drafts: [], notes: ['That code is not an authenticator setup key.'] }
}

function parseOne(uri: string): { drafts: AccountDraft[]; notes: string[] } {
  if (uri.startsWith('otpauth-migration://')) return parseMigrationUri(uri)
  try {
    const otp = URI.parse(uri)
    if (!(otp instanceof TOTP)) {
      return { drafts: [], notes: ['Only time-based codes can be added.'] }
    }
    return { drafts: [draftFromTotp(otp)], notes: [] }
  } catch {
    return { drafts: [], notes: ['That setup link could not be read.'] }
  }
}

function draftFromTotp(otp: TOTP): AccountDraft {
  let issuer = otp.issuer?.trim() ?? ''
  let label = otp.label?.trim() ?? ''
  if (issuer && label.toLowerCase().startsWith(`${issuer.toLowerCase()}:`)) {
    label = label.slice(issuer.length + 1)
  }
  if (!issuer && !label) issuer = 'Account'
  return {
    issuer: issuer.slice(0, 80),
    label: label.slice(0, 80),
    secret: otp.secret.base32.replace(/=+$/g, '').toUpperCase(),
    algorithm: normalizeAlgorithm(otp.algorithm),
    digits: otp.digits === 8 || otp.digits === 7 ? otp.digits : 6,
    period: clampPeriod(otp.period || 30),
  }
}

function clampPeriod(period: number): number {
  if (!Number.isFinite(period) || period <= 0) return 30
  return Math.min(300, Math.max(1, Math.round(period)))
}

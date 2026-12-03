import type { Account, Algorithm, LockTimeout, Settings } from './types.ts'
import { defaultSettings } from './types.ts'

const VAULT_KEY = 'authenticator.vault.v1'
const SETTINGS_KEY = 'authenticator.settings.v1'
const MAGIC = 'authenticator'
const ITERATIONS = 120_000

type PlainVault = {
  version: 1
  encrypted: false
  accounts: Account[]
}

type EncryptedVault = {
  version: 1
  encrypted: true
  salt: string
  iv: string
  data: string
}

type Vault = PlainVault | EncryptedVault

export type UnlockedVault = {
  accounts: Account[]
  key: CryptoKey
  salt: Uint8Array
}

export type LoadState = {
  settings: Settings
  accounts: Account[]
  locked: boolean
  problem: 'blocked' | 'damaged' | null
}

export function loadState(): LoadState {
  let settingsRaw: string | null
  let vaultRaw: string | null
  try {
    settingsRaw = localStorage.getItem(SETTINGS_KEY)
    vaultRaw = localStorage.getItem(VAULT_KEY)
  } catch {
    return { settings: { ...defaultSettings }, accounts: [], locked: false, problem: 'blocked' }
  }

  const settings = parseSettings(settingsRaw)
  const vault = parseVault(vaultRaw)
  if (vault.kind === 'damaged') {
    return { settings, accounts: [], locked: false, problem: 'damaged' }
  }
  if (vault.vault.encrypted) {
    return {
      settings: { ...settings, privacyEnabled: true },
      accounts: [],
      locked: true,
      problem: null,
    }
  }
  if (settings.privacyEnabled) saveSettings({ ...settings, privacyEnabled: false })
  return { settings: { ...settings, privacyEnabled: false }, accounts: vault.vault.accounts, locked: false, problem: null }
}

export function savePlain(accounts: Account[]): void {
  const vault: PlainVault = { version: 1, encrypted: false, accounts }
  localStorage.setItem(VAULT_KEY, JSON.stringify(vault))
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export async function protect(accounts: Account[], pin: string): Promise<UnlockedVault> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await deriveKey(pin, salt)
  await encryptAndSave(accounts, key, salt)
  return { accounts, key, salt }
}

export async function unlockVault(pin: string): Promise<UnlockedVault> {
  const vault = readVault()
  if (!vault.encrypted) throw new Error('Vault is not locked')
  const salt = fromBase64(vault.salt)
  const key = await deriveKey(pin, salt)
  const accounts = await decrypt(vault, key)
  return { accounts, key, salt }
}

export async function encryptAndSave(accounts: Account[], key: CryptoKey, salt: Uint8Array): Promise<void> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const plain = new TextEncoder().encode(JSON.stringify({ magic: MAGIC, accounts }))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: asBuffer(iv) }, key, asBuffer(plain))
  const vault: EncryptedVault = {
    version: 1,
    encrypted: true,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(cipher)),
  }
  localStorage.setItem(VAULT_KEY, JSON.stringify(vault))
}

export function eraseAll(): void {
  localStorage.removeItem(VAULT_KEY)
  localStorage.removeItem(SETTINGS_KEY)
}

async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', asBuffer(new TextEncoder().encode(pin)), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: asBuffer(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function decrypt(vault: EncryptedVault, key: CryptoKey): Promise<Account[]> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: asBuffer(fromBase64(vault.iv)) },
    key,
    asBuffer(fromBase64(vault.data)),
  )
  const parsed: unknown = JSON.parse(new TextDecoder().decode(plain))
  if (!parsed || typeof parsed !== 'object' || (parsed as { magic?: string }).magic !== MAGIC) {
    throw new Error('Unable to unlock')
  }
  return sanitizeAccounts((parsed as { accounts?: unknown }).accounts)
}

function parseSettings(raw: string | null): Settings {
  if (!raw) return { ...defaultSettings }
  try {
    const parsed = JSON.parse(raw) as Partial<Settings>
    return {
      privacyEnabled: Boolean(parsed.privacyEnabled),
      lockTimeout: isTimeout(parsed.lockTimeout) ? parsed.lockTimeout : 'immediate',
    }
  } catch {
    return { ...defaultSettings }
  }
}

function parseVault(raw: string | null): { kind: 'ok'; vault: Vault } | { kind: 'damaged' } {
  if (raw == null) return { kind: 'ok', vault: { version: 1, encrypted: false, accounts: [] } }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return { kind: 'damaged' }
    const record = parsed as Partial<Vault>
    if (record.encrypted === true) {
      if (
        typeof record.salt === 'string' &&
        record.salt.length > 0 &&
        typeof record.iv === 'string' &&
        record.iv.length > 0 &&
        typeof record.data === 'string' &&
        record.data.length > 0
      ) {
        return { kind: 'ok', vault: { version: 1, encrypted: true, salt: record.salt, iv: record.iv, data: record.data } }
      }
      return { kind: 'damaged' }
    }
    const accounts = 'accounts' in record ? record.accounts : []
    return { kind: 'ok', vault: { version: 1, encrypted: false, accounts: sanitizeAccounts(accounts) } }
  } catch {
    return { kind: 'damaged' }
  }
}

function readVault(): Vault {
  const parsed = parseVault(safeGet(VAULT_KEY))
  if (parsed.kind === 'damaged') throw new Error('Vault could not be read')
  return parsed.vault
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function sanitizeAccounts(value: unknown): Account[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const account = item as Partial<Account>
    if (typeof account.secret !== 'string' || !account.secret) return []
    const algorithm: Algorithm =
      account.algorithm === 'SHA256' || account.algorithm === 'SHA512' ? account.algorithm : 'SHA1'
    return [
      {
        id: typeof account.id === 'string' && account.id ? account.id : crypto.randomUUID(),
        issuer: typeof account.issuer === 'string' ? account.issuer.slice(0, 80) : '',
        label: typeof account.label === 'string' ? account.label.slice(0, 80) : '',
        secret: account.secret.replace(/[\s-]/g, '').replace(/=+$/g, '').toUpperCase(),
        algorithm,
        digits: account.digits === 8 || account.digits === 7 ? account.digits : 6,
        period: typeof account.period === 'number' && account.period > 0 ? Math.round(account.period) : 30,
        pinned: Boolean(account.pinned),
        order: typeof account.order === 'number' ? account.order : Date.now(),
        createdAt: typeof account.createdAt === 'number' ? account.createdAt : Date.now(),
      },
    ]
  })
}

function isTimeout(value: unknown): value is LockTimeout {
  return value === 'immediate' || value === '10s' || value === '1m' || value === '10m'
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i] ?? 0)
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function asBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

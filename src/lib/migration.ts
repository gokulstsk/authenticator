import { Secret } from 'otpauth'
import type { AccountDraft } from './types.ts'

type Field = {
  field: number
  wire: number
  value?: number
  bytes?: Uint8Array
}

export function parseMigrationUri(uri: string): { drafts: AccountDraft[]; notes: string[] } {
  try {
    const data = queryParam(uri, 'data')
    if (!data) return { drafts: [], notes: ['That export QR code is missing its data.'] }
    const payload = parseMessage(decodeBase64(data))
    const drafts: AccountDraft[] = []
    for (const field of payload) {
      if (field.field === 1 && field.bytes) {
        const draft = parseOtp(field.bytes)
        if (draft) drafts.push(draft)
      }
    }
    const batchSize = varintField(payload, 3)
    const batchIndex = varintField(payload, 4)
    const notes: string[] = []
    if (batchSize > 1) {
      notes.push(`Scanned part ${batchIndex + 1} of ${batchSize}. Scan the next export QR if you still have one.`)
    }
    if (drafts.length === 0) notes.push('No time-based accounts were found in that export.')
    return { drafts, notes }
  } catch {
    return { drafts: [], notes: ['That export QR code could not be read.'] }
  }
}

function parseOtp(bytes: Uint8Array): AccountDraft | null {
  const fields = parseMessage(bytes)
  const secretBytes = bytesField(fields, 1)
  if (!secretBytes || secretBytes.length === 0) return null
  const type = varintField(fields, 6)
  if (type === 1) return null

  const rawName = textField(fields, 2)
  let issuer = textField(fields, 3)
  let label = rawName
  if (issuer && label.toLowerCase().startsWith(`${issuer.toLowerCase()}:`)) {
    label = label.slice(issuer.length + 1)
  } else if (!issuer && label.includes(':')) {
    const splitAt = label.indexOf(':')
    issuer = label.slice(0, splitAt)
    label = label.slice(splitAt + 1)
  }

  const algorithm = algorithmName(varintField(fields, 4))
  const digits = varintField(fields, 5) === 2 ? 8 : 6
  const secret = new Secret({ buffer: new Uint8Array(secretBytes).buffer }).base32.replace(/=+$/g, '').toUpperCase()
  if (!secret) return null

  return {
    issuer: (issuer || 'Account').slice(0, 80),
    label: label.slice(0, 80),
    secret,
    algorithm,
    digits,
    period: 30,
  }
}

function algorithmName(value: number): AccountDraft['algorithm'] {
  if (value === 2) return 'SHA256'
  if (value === 3) return 'SHA512'
  return 'SHA1'
}

function parseMessage(buf: Uint8Array): Field[] {
  const fields: Field[] = []
  let offset = 0
  while (offset < buf.length) {
    const key = readVarint(buf, offset)
    offset = key.offset
    const field = key.value >>> 3
    const wire = key.value & 7
    if (wire === 0) {
      const next = readVarint(buf, offset)
      offset = next.offset
      fields.push({ field, wire, value: next.value })
    } else if (wire === 2) {
      const length = readVarint(buf, offset)
      offset = length.offset
      const end = offset + length.value
      if (end > buf.length) throw new Error('truncated')
      fields.push({ field, wire, bytes: buf.slice(offset, end) })
      offset = end
    } else if (wire === 5) {
      offset += 4
    } else if (wire === 1) {
      offset += 8
    } else {
      throw new Error('unsupported')
    }
  }
  return fields
}

function readVarint(buf: Uint8Array, start: number): { value: number; offset: number } {
  let value = 0
  let shift = 0
  let offset = start
  while (offset < buf.length && shift < 35) {
    const byte = buf[offset]
    offset += 1
    if (byte === undefined) break
    value |= (byte & 0x7f) << shift
    if ((byte & 0x80) === 0) return { value, offset }
    shift += 7
  }
  throw new Error('bad varint')
}

function bytesField(fields: Field[], field: number): Uint8Array | null {
  return fields.find((item) => item.field === field)?.bytes ?? null
}

function textField(fields: Field[], field: number): string {
  const bytes = bytesField(fields, field)
  return bytes ? new TextDecoder().decode(bytes) : ''
}

function varintField(fields: Field[], field: number): number {
  return fields.find((item) => item.field === field)?.value ?? 0
}

function queryParam(uri: string, key: string): string {
  const query = uri.split('?')[1] ?? ''
  for (const part of query.split('&')) {
    const [rawKey, ...rest] = part.split('=')
    if (!rawKey) continue
    if (decodeURIComponent(rawKey) === key) return decodeURIComponent(rest.join('='))
  }
  return ''
}

function decodeBase64(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

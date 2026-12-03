import { Secret, TOTP } from 'otpauth'
import { parseMigrationUri } from '../src/lib/migration.ts'

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
assert(TOTP.generate({ secret, digits: 8, timestamp: 59_000 }) === '94287082', 'RFC 6238 at 59s')
assert(TOTP.generate({ secret, digits: 8, timestamp: 1_111_111_109_000 }) === '07081804', 'RFC 6238 at 1111111109s')
assert(TOTP.generate({ secret, digits: 6, timestamp: 59_000 }) === '287082', '6-digit truncation')

function varint(value) {
  const bytes = []
  let rest = value
  while (rest > 127) {
    bytes.push((rest & 0x7f) | 0x80)
    rest >>>= 7
  }
  bytes.push(rest)
  return bytes
}
function fieldBytes(field, bytes) {
  return [...varint((field << 3) | 2), ...varint(bytes.length), ...bytes]
}
function fieldVarint(field, value) {
  return [...varint(field << 3), ...varint(value)]
}

const raw = new TextEncoder().encode('Hello!')
const otp = [
  ...fieldBytes(1, [...raw]),
  ...fieldBytes(2, [...new TextEncoder().encode('ada@gmail.com')]),
  ...fieldBytes(3, [...new TextEncoder().encode('Google')]),
  ...fieldVarint(4, 1),
  ...fieldVarint(5, 1),
  ...fieldVarint(6, 2),
]
const payload = new Uint8Array([
  ...fieldBytes(1, otp),
  ...fieldVarint(2, 1),
  ...fieldVarint(3, 2),
  ...fieldVarint(4, 0),
])
const data = btoa(String.fromCharCode(...payload))
const parsed = parseMigrationUri(`otpauth-migration://offline?data=${encodeURIComponent(data)}`)
assert(parsed.drafts.length === 1, 'one migrated account')
assert(parsed.drafts[0].issuer === 'Google', 'issuer')
assert(parsed.drafts[0].label === 'ada@gmail.com', 'label')
assert(parsed.drafts[0].secret === new Secret({ buffer: raw.buffer }).base32.replace(/=+$/g, ''), 'secret')
assert(parsed.notes[0]?.includes('part 1 of 2'), 'batch note')

console.log('otp and migration checks passed')

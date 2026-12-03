# Import and export

Every path that adds accounts produces `AccountDraft` values and passes them to `addDrafts`. Duplicates (same secret, issuer, and label) are skipped and counted in the toast.

## Backup file

Downloaded from **Transfer codes** or from the confirm dialog in `downloadBackup`.

```json
{
  "version": 1,
  "exportedAt": "2026-12-03T05:00:00.000Z",
  "accounts": [
    {
      "id": "uuid",
      "issuer": "GitHub",
      "label": "octocat",
      "secret": "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
      "algorithm": "SHA1",
      "digits": 6,
      "period": 30,
      "pinned": false,
      "order": 1
    }
  ]
}
```

`parseImportText` accepts:

- That object (`accounts` array)
- A bare JSON array of account objects

`id`, `pinned`, `order`, and `createdAt` are read by `sanitizeAccounts` but `addDrafts` assigns a new id, clears the pin, and appends a new order. Restoring a backup does not preserve row position or pin state.

A file that is JSON but contains no usable secrets reports “No accounts were found in that backup.” Invalid JSON reports “That backup could not be read.”

## Setup URI

Standard Key URI format, produced by `accountToUri` and accepted by `parseSetupText`:

```text
otpauth://totp/GitHub:octocat?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=GitHub&algorithm=SHA1&digits=6&period=30
```

- Only `otpauth://totp/` links are imported. HOTP links return “Only time-based codes can be added.”
- Issuer may also be taken from the label prefix (`Issuer:account`).
- Algorithm defaults to SHA-1. Digits default to 6 unless the URI says 7 or 8. Period defaults to 30 and is clamped to 1–300 seconds.
- The secret is stored as unpadded uppercase Base32.

The transfer screen renders one QR code per account from this URI (error correction level M). Scanning that code on another copy of the app, or in another TOTP authenticator, recreates the account.

A text blob may contain several `otpauth://` or `otpauth-migration://` URIs. Each one is parsed and the drafts are combined.

## Manual entry

The form requires an account name and a setup key. Advanced options set algorithm (`SHA1`, `SHA256`, `SHA512`), digits (6 or 8), and period. The preview calls the same `generateCode` path as the account list.

Validation errors:

- Empty name: “Name this account so you can recognize it.”
- Non-Base32 characters: “Use the setup key from your provider. Letters A to Z and digits 2 to 7 only.”
- Shorter than 8 characters: “That setup key is too short.”
- Longer than 128 characters: “That setup key is too long.”

## Google Authenticator export

`otpauth-migration://offline?data=...` is the export format used by Google Authenticator. `parseMigrationUri` Base64-decodes `data` (URL-safe alphabet) and walks a small protobuf decoder. Only the wire types this payload uses are implemented: varint, length-delimited bytes, and the fixed 32- and 64-bit skips.

Migration payload fields that matter:

| Field | Meaning |
| --- | --- |
| 1 | Repeated OTP parameters message |
| 2 | Version (ignored) |
| 3 | Batch size |
| 4 | Batch index (0-based) |

Each OTP message:

| Field | Meaning |
| --- | --- |
| 1 | Raw secret bytes |
| 2 | Name (`issuer:account` or the account name) |
| 3 | Issuer |
| 4 | Algorithm: 1 SHA-1, 2 SHA-256, 3 SHA-512 (anything else becomes SHA-1) |
| 5 | Digits: 1 → 6, 2 → 8 |
| 6 | Type: 1 HOTP (skipped), 2 TOTP |

When `batch size` is greater than 1, the import note is `Scanned part N of M. Scan the next export QR if you still have one.` Each part is imported on its own scan. There is no session that waits for the rest of the batch.

Period is always 30 seconds for migrated accounts.

`scripts/check.mjs` builds a two-part migration payload and checks issuer, label, secret, and the batch note, and checks three RFC 6238 TOTP vectors. Run it with `node scripts/check.mjs`.

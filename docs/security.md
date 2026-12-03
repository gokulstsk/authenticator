# Security

Authenticator treats the browser origin as the trust boundary. Secrets are generated into codes on the device. Nothing in the app sends them to a server.

## Storage keys

| Key | Contents |
| --- | --- |
| `authenticator.vault.v1` | Accounts, plaintext or encrypted |
| `authenticator.settings.v1` | `{ privacyEnabled, lockTimeout }` |
| `authenticator.glass` | Appearance tint only (0–100). Not a secret and not part of a backup. |

Both live in `localStorage` for this origin. Clearing site data deletes them. Another origin cannot read them.

## Plain vault

When the privacy screen is off:

```json
{
  "version": 1,
  "encrypted": false,
  "accounts": []
}
```

Each account includes `id`, `issuer`, `label`, `secret` (Base32), `algorithm`, `digits`, `period`, `pinned`, `order`, and `createdAt`. The secret is the TOTP seed. Anyone who can open DevTools on this origin can read it.

`loadState` forces `privacyEnabled` back to `false` if settings claim a PIN but the vault is not encrypted, so a mismatched flag cannot pretend the data is locked.

## Encrypted vault

Turning on the privacy screen calls `protect` in `src/lib/vault.ts`.

1. A 16-byte salt is generated with `crypto.getRandomValues`.
2. The 4-digit PIN is run through PBKDF2-SHA-256 for 120,000 iterations.
3. That derives a non-extractable AES-GCM 256-bit `CryptoKey`.
4. The payload `{ magic: "authenticator", accounts }` is encrypted with a fresh 12-byte IV.
5. Salt, IV, and ciphertext are stored as Base64.

```json
{
  "version": 1,
  "encrypted": true,
  "salt": "<base64>",
  "iv": "<base64>",
  "data": "<base64>"
}
```

Unlock derives the same key and decrypts. The plaintext must carry `magic: "authenticator"` or unlock fails. A wrong PIN fails AES-GCM authentication and `unlock` returns `false`.

The `CryptoKey` and salt are kept in refs inside `StoreProvider`. They are not written to `localStorage` and are dropped on lock. Later saves call `encryptAndSave` with the same salt and a new IV.

Changing the PIN re-runs `protect` on the current accounts, which replaces the salt and ciphertext.

## Lock behavior

`settings.privacyEnabled` must be true. Leaving the tab records a timestamp on `visibilitychange`. Coming back locks if the hidden time is at least the configured timeout:

| Setting | Delay |
| --- | --- |
| `immediate` | 0 ms (locks on return) |
| `10s` | 10 seconds |
| `1m` | 1 minute |
| `10m` | 10 minutes |

Locking nulls the key, clears the account list from memory, and shows `LockScreen`. The ciphertext stays in `localStorage`. While locked, navigation is forced back to `#/`.

There is no lock while the tab stays visible. The timeout does not run on a timer in the foreground.

## Erase

The lock screen can erase the vault. `eraseAll` removes both storage keys, resets settings, and leaves the app unlocked with an empty list. This is the recovery path when the PIN is forgotten. It does not restore accounts.

## Backup files

`downloadBackup` in `src/App.tsx` writes a JSON file named `authenticator-backup-YYYY-MM-DD.json`. Secrets in that file are not encrypted. Transfer QR codes are standard `otpauth://totp/...` URIs, which also embed the secret. The app asks for confirmation before download and shows a warning on the transfer screen.

## Limits

The PIN slows someone who finds a locked browser profile or a copied `localStorage` blob. It does not:

- Stop a person who uses the unlocked app
- Stop malware or an extension that can read the page while it is unlocked
- Protect a backup file or a photographed QR code
- Survive if the user forgets the PIN
- Rate-limit PIN guesses beyond the cost of PBKDF2 on that device
- Provide a recovery code or a second factor for the vault itself

Setup-key validation (`draftFromFields`) accepts Base32 alphabet `A–Z` and `2–7`, length 8–128, after stripping spaces, hyphens, and padding. `sanitizeAccounts` drops records with an empty secret and clamps issuer and label to 80 characters. Digits are 6, 7, or 8. Unknown algorithms become SHA-1. Periods of 0 or less become 30 seconds; import parsing also clamps the period to 1–300 seconds.

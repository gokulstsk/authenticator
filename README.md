# Authenticator

A browser authenticator for phones and desktops. It generates standard time-based one-time passwords (TOTP), scans setup QR codes, and keeps secrets in this browser.

Codes are not uploaded. A privacy PIN hides them with AES-GCM. A downloaded backup contains the raw setup keys — keep that file private.

This is an unofficial replica and is not affiliated with Google.

## Features

- TOTP codes with SHA-1, SHA-256, or SHA-512, 6–8 digits, and a configurable period
- Add accounts by scanning a QR code, uploading a QR image, typing a setup key, or pasting an `otpauth://` link
- Import Google Authenticator export QR codes (`otpauth-migration://`), including multi-part exports
- Search, pin, reorder, edit, and remove accounts
- Copy a code with a tap, or with the row menu
- Privacy PIN (4 digits) that encrypts the vault and locks the screen when you leave the tab
- JSON backup download and restore, plus per-account QR codes for transfer
- Installable as a standalone web app; a service worker caches the shell in production builds

## Quick start

Requires Node.js.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Typecheck and produce `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint |
| `node scripts/check.mjs` | Check RFC 6238 vectors and migration parsing |

## Using the app

1. **Add an account.** Use the + button, then scan the QR code from a site’s security settings, or enter the setup key. Demo accounts can be added from the empty state and removed later.
2. **Copy a code.** Tap the code. It refreshes on the account’s period (usually 30 seconds). The ring turns urgent in the last 5 seconds.
3. **Keep a way back in.** Secrets stay in this browser. Export a backup from **Transfer codes** before you clear site data or move to another device.

### Keyboard

| Key | Action |
| --- | --- |
| `/` | Focus search on the home screen |
| `N` | Open the add-account menu |
| `?` | Open Help |
| `Escape` | Close the top overlay, or go back |

### Routes

Navigation is hash-based.

| Hash | Screen |
| --- | --- |
| `#/` | Account list |
| `#/add` | Enter a setup key |
| `#/scan` | Camera scanner |
| `#/settings` | Privacy PIN, lock timeout, appearance |
| `#/transfer` | Backup, QR export, import |
| `#/how` | How it works |
| `#/help` | Shortcuts and troubleshooting |
| `#/edit/<id>` | Edit one account |

On screens wider than 960px the navigation drawer becomes a sidebar.

## Security in short

- Without a PIN, accounts are stored as JSON in `localStorage` under `authenticator.vault.v1`.
- With a PIN, the same key holds an AES-GCM ciphertext. The key is derived with PBKDF2-SHA-256 (120,000 iterations) and never written to storage. It lives only in memory until the vault locks.
- Locking clears accounts from React state. The timeout (`immediate`, `10s`, `1m`, `10m`) is measured from when the tab becomes hidden.
- A forgotten PIN cannot be recovered. The lock screen can erase the vault, which deletes every account on this origin.
- Backups and transfer QR codes are plaintext secrets. Anyone with the file or the QR can generate your codes.
- The PIN is a screen lock for this origin. It does not protect against malware on the device, a compromised browser profile, or someone who can read `localStorage` while the vault is unlocked.

Details: [docs/security.md](docs/security.md).

## Project layout

```
src/
  App.tsx                 screens, hash routing, backup download
  main.tsx                React mount; registers the service worker in production
  components/             UI (list, scanner, lock, transfer, settings)
  state/store.tsx         accounts, persistence, lock lifecycle
  lib/otp.ts              TOTP, otpauth URIs, import parsing
  lib/migration.ts        Google Authenticator export protobuf
  lib/vault.ts            localStorage vault and PIN encryption
  lib/types.ts            Account and Settings
public/
  sw.js                   production shell cache
  manifest.webmanifest    installable app metadata
scripts/check.mjs         OTP and migration checks
```

## Documentation

- [Architecture](docs/architecture.md) — data flow, state, and screens
- [Security](docs/security.md) — vault format, PIN, and threat boundaries
- [Import and export](docs/import-export.md) — backup JSON, `otpauth://`, and migration QR codes

## Stack

React 19, TypeScript, Vite. TOTP comes from [`otpauth`](https://github.com/hectorm/otpauth). QR scanning uses `@zxing/browser`. QR images are drawn with `qrcode`.

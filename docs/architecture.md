# Architecture

Authenticator is a single-page React app. All account data stays in the browser. There is no backend.

## Runtime

`src/main.tsx` mounts `App` and, in production builds only, registers `public/sw.js`. The worker caches same-origin GET responses and serves the cache when the network fails. Account secrets are not part of those responses. They stay in `localStorage` and in memory until the user exports a backup or a transfer QR.

`src/App.tsx` owns navigation. The URL hash is the source of truth (`screenFromHash` / `hashFor`). Overlays (drawer, add menu, account menu, confirm dialog) are local React state and close when the hash changes.

Wide layout (`min-width: 960px`) shows a persistent sidebar. Narrow layout uses the drawer.

## State

`StoreProvider` in `src/state/store.tsx` loads the vault once, then exposes accounts and settings through `useStore`.

Writes go through `persist`. It updates React state immediately and serializes saves on a promise queue so two quick edits cannot finish out of order. If a privacy key is in memory, the queue writes ciphertext; otherwise it writes plaintext.

Duplicate detection runs in `addDrafts`. An import is skipped when the normalized secret, issuer, and label already match an account (issuer and label compared case-insensitively).

## Code generation

`src/lib/otp.ts` wraps `otpauth`. `generateCode` returns a string or `null` when the secret is empty or not valid Base32. `cycle` computes seconds remaining and a 0–1 progress value used by the timer ring. The last 5 seconds are marked expiring.

`AccountList` ticks every 200ms (and again when the tab becomes visible) so every visible code and ring stay in step with `Date.now()`. Codes follow the device clock. A wrong clock produces wrong codes.

## Adding accounts

All import paths end in `parseImportText` (`src/lib/otp.ts`) and then `store.addDrafts`:

| Source | Parser |
| --- | --- |
| Camera (`Scanner`) or uploaded QR image | Decoded text → `parseImportText` |
| Pasted text or uploaded `.json` | `parseImportText` |
| Manual form | `draftFromFields`, then a one-item `addDrafts` |

`parseImportText` branches on the payload:

- JSON object or array → backup accounts
- `otpauth://` or `otpauth-migration://` URIs → setup links
- Anything else → a note and no drafts

Migration payloads are decoded in `src/lib/migration.ts`. HOTP entries (type `1`) are dropped. TOTP entries default to a 30-second period because the migration payload does not carry one.

## Screens

| Component | Role |
| --- | --- |
| `AccountList` / `AccountRow` | Sorted, filtered list; tap to copy |
| `FabMenu` | Scan or enter a key |
| `Scanner` | Live camera via ZXing |
| `ManualEntry` | Issuer, secret, optional algorithm / digits / period, live preview |
| `EditAccount` | Rename, or remove |
| `TransferScreen` | Backup file, per-account QR, image and JSON import |
| `SettingsScreen` | PIN, lock timeout, glass tint |
| `LockScreen` | 4-digit PIN entry, confirm, and erase |
| `InfoScreens` | How it works, help |

Sorting (`sortAccounts`) puts pinned accounts first, then higher `order` first. Move up/down swaps order among neighbors. Search ranks issuer and label matches and hides non-matches.

## Appearance

`LiquidGlass` and `glass.css` draw the background. The tint slider (0–100, default 46) is stored in `localStorage` under `authenticator.glass` and applied as the `--glass-tint` CSS variable. It is separate from the vault and is not included in backups.

## What is not here

There is no account sync, no cloud backup, and no sign-in. Transfer between devices is a file or a QR code the user carries themselves.

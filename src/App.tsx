import { useEffect, useState } from 'react'
import { AccountList } from './components/AccountList.tsx'
import { Dialog } from './components/Dialog.tsx'
import { Drawer, Sidebar } from './components/Drawer.tsx'
import { EditAccount } from './components/EditAccount.tsx'
import { FabMenu } from './components/FabMenu.tsx'
import { HelpScreen, HowItWorks } from './components/InfoScreens.tsx'
import { LiquidGlass, useGlassTint } from './components/LiquidGlass.tsx'
import { LockScreen } from './components/LockScreen.tsx'
import { Mark } from './components/Logo.tsx'
import { ManualEntry } from './components/ManualEntry.tsx'
import { Scanner } from './components/Scanner.tsx'
import { SearchBar } from './components/SearchBar.tsx'
import { SettingsScreen } from './components/SettingsScreen.tsx'
import { Sheet } from './components/Sheet.tsx'
import { TransferScreen } from './components/TransferScreen.tsx'
import { Icon } from './components/Icons.tsx'
import { accountSubtitle, accountTitle } from './lib/format.ts'
import { DEMO_ACCOUNTS, generateCode, parseImportText } from './lib/otp.ts'
import type { Account, AccountDraft } from './lib/types.ts'
import { StoreProvider } from './state/store.tsx'
import { useStore } from './state/useStore.ts'

type Screen =
  | { name: 'home' }
  | { name: 'manual' }
  | { name: 'scanner' }
  | { name: 'settings' }
  | { name: 'transfer' }
  | { name: 'how' }
  | { name: 'help' }
  | { name: 'edit'; id: string }

type Destination = 'home' | 'transfer' | 'how' | 'settings' | 'help'

type ConfirmState = {
  title: string
  body: string
  confirmLabel: string
  danger?: boolean
  run: () => void
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function Shell() {
  const store = useStore()
  const wide = useWide()
  const [screen, setScreen] = useState<Screen>(() => screenFromHash())
  const [query, setQuery] = useState('')
  const [drawer, setDrawer] = useState(false)
  const [fabOpen, setFabOpen] = useState(false)
  const [deviceOpen, setDeviceOpen] = useState(false)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [flashId, setFlashId] = useState<string | null>(null)
  const [pinMode, setPinMode] = useState<'setup' | 'change' | null>(null)
  const [glassTint, setGlassTint] = useGlassTint()

  useEffect(() => {
    if (!location.hash) history.replaceState(null, '', '#/')
    const sync = () => {
      setScreen(screenFromHash())
      setDrawer(false)
      setFabOpen(false)
      setMenuId(null)
      setDeviceOpen(false)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  function closeOverlays() {
    setDrawer(false)
    setFabOpen(false)
    setMenuId(null)
    setDeviceOpen(false)
  }

  useEffect(() => {
    if (store.locked && location.hash !== '#/' && location.hash !== '') location.hash = '#/'
  }, [store.locked])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      if (event.key === 'Escape') {
        if (confirm) setConfirm(null)
        else if (pinMode) setPinMode(null)
        else if (menuId) setMenuId(null)
        else if (deviceOpen) setDeviceOpen(false)
        else if (fabOpen) setFabOpen(false)
        else if (drawer) setDrawer(false)
        else if (screen.name !== 'home' && !store.locked) history.back()
        return
      }
      if (typing || store.locked || pinMode) return
      if (event.key === '/' && screen.name === 'home') {
        event.preventDefault()
        document.getElementById('account-search')?.focus()
      } else if ((event.key === 'n' || event.key === 'N') && screen.name === 'home') {
        event.preventDefault()
        setFabOpen(true)
      } else if (event.key === '?' ) {
        location.hash = '#/help'
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirm, menuId, deviceOpen, fabOpen, drawer, screen.name, store.locked, pinMode])

  function go(next: Screen) {
    closeOverlays()
    const hash = hashFor(next)
    if (location.hash === hash) setScreen(next)
    else location.hash = hash
  }

  function goDestination(destination: Destination) {
    if (destination === 'home') go({ name: 'home' })
    else go({ name: destination })
  }

  function addAndReturn(drafts: AccountDraft[], success?: string): boolean {
    const result = store.addDrafts(drafts)
    if (result.failed) return false
    if (result.added === 0) {
      store.showToast(result.skipped > 0 ? 'Already on this device' : 'Nothing new to add')
      return false
    }
    setQuery('')
    setFlashId(result.ids[0] ?? null)
    window.setTimeout(() => setFlashId(null), 1600)
    const noun = result.added === 1 ? 'Account added' : `${result.added} accounts added`
    const extra = result.skipped > 0 ? ` ${result.skipped} already here.` : ''
    store.showToast(success ?? `${noun}.${extra}`.trim())
    go({ name: 'home' })
    return true
  }

  async function copy(account: Account) {
    const code = generateCode(account)
    if (!code) {
      store.showToast('This setup key is invalid')
      return
    }
    const ok = await copyText(code)
    if (!ok) {
      store.showToast(`Clipboard blocked. Code is ${code}`)
      return
    }
    setCopiedId(account.id)
    window.setTimeout(() => setCopiedId((current) => (current === account.id ? null : current)), 1400)
    store.showToast('Code copied')
    navigator.vibrate?.(10)
  }

  function askRemove(account: Account) {
    setMenuId(null)
    setConfirm({
      title: 'Remove account?',
      body: `You will stop getting codes for ${accountTitle(account)}. This cannot be undone.`,
      confirmLabel: 'Remove',
      danger: true,
      run: () => store.removeAccount(account.id),
    })
  }

  function exportBackup() {
    if (store.accounts.length === 0) return
    setConfirm({
      title: 'Download backup?',
      body: 'This file contains your secret keys. Store it somewhere private. Anyone with the file can generate your codes.',
      confirmLabel: 'Download',
      run: () => downloadBackup(store.accounts),
    })
  }

  const menuAccount = store.accounts.find((account) => account.id === menuId)
  const editing = screen.name === 'edit' ? store.accounts.find((account) => account.id === screen.id) : undefined
  const destination: Destination =
    screen.name === 'transfer' || screen.name === 'how' || screen.name === 'settings' || screen.name === 'help'
      ? screen.name
      : 'home'

  if (store.problem) {
    return (
      <div className="stage">
        <div className="boot problem">
          <Mark size={72} />
          <h1>{store.problem === 'blocked' ? 'This browser can’t store codes' : 'Saved codes could not be read'}</h1>
          <p>
            {store.problem === 'blocked'
              ? 'Authenticator keeps verification secrets in this browser. Private windows and blocked site data prevent that. Open this site in a normal window and allow site data.'
              : 'The saved copy on this device is damaged, so it was left untouched. Reloading may work. Erasing removes it permanently.'}
          </p>
          <div className="problem-actions">
            <button type="button" className="btn primary" onClick={() => location.reload()}>
              Reload
            </button>
            {store.problem === 'damaged' ? (
              <button
                type="button"
                className="btn danger"
                onClick={() =>
                  setConfirm({
                    title: 'Erase codes on this device?',
                    body: 'This permanently removes the unreadable copy. You will need each site’s setup key to add accounts again.',
                    confirmLabel: 'Erase',
                    danger: true,
                    run: () => store.erase(),
                  })
                }
              >
                Erase and start over
              </button>
            ) : null}
          </div>
        </div>
        {confirm ? (
          <Dialog
            title={confirm.title}
            body={confirm.body}
            confirmLabel={confirm.confirmLabel}
            danger={confirm.danger}
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              confirm.run()
              setConfirm(null)
            }}
          />
        ) : null}
      </div>
    )
  }

  if (!store.ready) {
    return (
      <div className="stage">
        <div className="boot">
          <Mark size={72} />
        </div>
      </div>
    )
  }

  const header = (
    <div className="chrome">
      <header className="home-head">
        <h1>Authenticator</h1>
      </header>
      <SearchBar query={query} onQuery={setQuery} onMenu={() => setDrawer(true)} onDevice={() => setDeviceOpen(true)} />
    </div>
  )

  return (
    <div className="stage">
      <LiquidGlass />
      <div className="frame" inert={store.locked || pinMode ? true : undefined}>
        <Sidebar current={destination} count={store.accounts.length} onNavigate={goDestination} />
        <div className="main">
          <div className="main-inner" inert={screen.name !== 'home' ? true : undefined}>
            <AccountList
              header={header}
              accounts={store.accounts}
              query={query}
              copiedId={copiedId}
              flashId={flashId}
              wide={wide}
              onCopy={(account) => void copy(account)}
              onEdit={(account) => go({ name: 'edit', id: account.id })}
              onDelete={askRemove}
              onMore={(account) => setMenuId(account.id)}
              onScan={() => go({ name: 'scanner' })}
              onManual={() => go({ name: 'manual' })}
              onDemo={() => addAndReturn([...DEMO_ACCOUNTS].reverse(), 'Demo accounts added. You can remove them anytime.')}
            />
            {screen.name === 'home' ? (
              <FabMenu
                open={fabOpen}
                onToggle={() => setFabOpen((open) => !open)}
                onScan={() => go({ name: 'scanner' })}
                onManual={() => go({ name: 'manual' })}
              />
            ) : null}
          </div>

          {screen.name === 'manual' ? (
            <ManualEntry onBack={() => history.back()} onAdd={(draft) => addAndReturn([draft])} />
          ) : null}
          {screen.name === 'edit' ? (
            <EditAccount
              account={editing}
              onBack={() => history.back()}
              onSave={(patch) => {
                if (!editing) return
                store.updateAccount(editing.id, patch)
                store.showToast('Account saved')
                go({ name: 'home' })
              }}
              onDelete={() => editing && askRemove(editing)}
            />
          ) : null}
          {screen.name === 'settings' ? (
            <SettingsScreen
              settings={store.settings}
              onBack={() => history.back()}
              onPrivacy={(enabled) => {
                if (enabled) setPinMode('setup')
                else {
                  setConfirm({
                    title: 'Turn off the privacy screen?',
                    body: 'Your codes will stay in this browser without a PIN.',
                    confirmLabel: 'Turn off',
                    run: () => store.disablePrivacy(),
                  })
                }
              }}
              onChangePin={() => setPinMode('change')}
              onTimeout={store.setLockTimeout}
              onTransfer={() => go({ name: 'transfer' })}
              glassTint={glassTint}
              onGlassTint={setGlassTint}
            />
          ) : null}
          {screen.name === 'transfer' ? (
            <TransferScreen
              accounts={store.accounts}
              onBack={() => history.back()}
              onScan={() => go({ name: 'scanner' })}
              onExport={exportBackup}
              onReject={store.showToast}
              onImport={(drafts, note) => {
                const batch = note?.startsWith('Scanned part') ? note : undefined
                return addAndReturn(drafts, batch)
              }}
              />
          ) : null}
          {screen.name === 'how' ? <HowItWorks onBack={() => history.back()} onAdd={() => go({ name: 'manual' })} /> : null}
          {screen.name === 'help' ? <HelpScreen onBack={() => history.back()} /> : null}

          {deviceOpen ? (
            <Sheet title="This browser" subtitle="Codes are not synced" onClose={() => setDeviceOpen(false)}>
              <p className="sheet-copy">
                Verification secrets stay in this browser. Export a backup if you want to move them to a phone or another computer.
              </p>
              <button
                type="button"
                className="action"
                onClick={() => {
                  setDeviceOpen(false)
                  go({ name: 'transfer' })
                }}
              >
                <Icon name="transfer" />
                Transfer codes
              </button>
            </Sheet>
          ) : null}

          {menuAccount ? (
            <Sheet title={accountTitle(menuAccount)} subtitle={accountSubtitle(menuAccount)} onClose={() => setMenuId(null)}>
              <button
                type="button"
                className="action"
                onClick={() => {
                  setMenuId(null)
                  void copy(menuAccount)
                }}
              >
                <Icon name="check" />
                Copy code
              </button>
              <button
                type="button"
                className="action"
                onClick={() => {
                  const id = menuAccount.id
                  setMenuId(null)
                  go({ name: 'edit', id })
                }}
              >
                <Icon name="edit" />
                Edit account
              </button>
              <button
                type="button"
                className="action"
                onClick={() => {
                  store.updateAccount(menuAccount.id, { pinned: !menuAccount.pinned })
                  setMenuId(null)
                }}
              >
                <Icon name="pin" />
                {menuAccount.pinned ? 'Unpin' : 'Pin to top'}
              </button>
              <button
                type="button"
                className="action"
                onClick={() => {
                  store.move(menuAccount.id, -1)
                  setMenuId(null)
                }}
              >
                <Icon name="up" />
                Move up
              </button>
              <button
                type="button"
                className="action"
                onClick={() => {
                  store.move(menuAccount.id, 1)
                  setMenuId(null)
                }}
              >
                <Icon name="down" />
                Move down
              </button>
              <button type="button" className="action danger" onClick={() => askRemove(menuAccount)}>
                <Icon name="trash" />
                Remove account
              </button>
            </Sheet>
          ) : null}

          {store.toast ? (
            <div className="snackbar" role="status">
              {store.toast}
            </div>
          ) : null}
        </div>
        {drawer && !wide ? (
          <Drawer
            open
            current={destination}
            count={store.accounts.length}
            onClose={() => setDrawer(false)}
            onNavigate={goDestination}
          />
        ) : null}
      </div>

      {screen.name === 'scanner' && !store.locked ? (
        <Scanner
          onClose={() => history.back()}
          onManual={() => go({ name: 'manual' })}
          onReject={store.showToast}
          onText={(text) => {
            const parsed = parseImportText(text)
            if (parsed.drafts.length === 0) {
              store.showToast(parsed.notes[0] ?? 'That QR code is not a setup key.')
              return false
            }
            const batch = parsed.notes.find((note) => note.startsWith('Scanned part'))
            return addAndReturn(parsed.drafts, batch)
          }}
        />
      ) : null}

      {store.locked ? (
        <LockScreen purpose="unlock" onSubmit={store.unlock} onErase={store.erase} />
      ) : pinMode ? (
        <LockScreen
          purpose={pinMode}
          onCancel={() => setPinMode(null)}
          onSubmit={async (pin) => {
            try {
              await store.enablePrivacy(pin)
              setPinMode(null)
              store.showToast(pinMode === 'change' ? 'PIN changed' : 'Privacy screen on')
              return true
            } catch {
              return false
            }
          }}
        />
      ) : null}

      {confirm ? (
        <Dialog
          title={confirm.title}
          body={confirm.body}
          confirmLabel={confirm.confirmLabel}
          danger={confirm.danger}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.run()
            setConfirm(null)
          }}
        />
      ) : null}
    </div>
  )
}

function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 960px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 960px)')
    const onChange = () => setWide(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return wide
}

function screenFromHash(): Screen {
  const hash = location.hash
  if (hash === '#/add') return { name: 'manual' }
  if (hash === '#/scan') return { name: 'scanner' }
  if (hash === '#/settings') return { name: 'settings' }
  if (hash === '#/transfer') return { name: 'transfer' }
  if (hash === '#/how') return { name: 'how' }
  if (hash === '#/help') return { name: 'help' }
  if (hash.startsWith('#/edit/')) return { name: 'edit', id: decodeURIComponent(hash.slice('#/edit/'.length)) }
  return { name: 'home' }
}

function hashFor(screen: Screen): string {
  switch (screen.name) {
    case 'home':
      return '#/'
    case 'manual':
      return '#/add'
    case 'scanner':
      return '#/scan'
    case 'settings':
      return '#/settings'
    case 'transfer':
      return '#/transfer'
    case 'how':
      return '#/how'
    case 'help':
      return '#/help'
    case 'edit':
      return `#/edit/${encodeURIComponent(screen.id)}`
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const field = document.createElement('textarea')
      field.value = text
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.left = '-9999px'
      document.body.appendChild(field)
      field.select()
      const ok = document.execCommand('copy')
      field.remove()
      return ok
    } catch {
      return false
    }
  }
}

function downloadBackup(accounts: Account[]) {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    accounts: accounts.map((account) => ({
      id: account.id,
      issuer: account.issuer,
      label: account.label,
      secret: account.secret,
      algorithm: account.algorithm,
      digits: account.digits,
      period: account.period,
      pinned: account.pinned,
      order: account.order,
    })),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `authenticator-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

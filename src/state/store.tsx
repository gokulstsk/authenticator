import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { moveAccount } from '../lib/format.ts'
import { normalizeSecret } from '../lib/otp.ts'
import type { Account, AccountDraft, LockTimeout, Settings } from '../lib/types.ts'
import { encryptAndSave, eraseAll, loadState, protect, savePlain, saveSettings, unlockVault } from '../lib/vault.ts'

const TIMEOUT_MS: Record<LockTimeout, number> = {
  immediate: 0,
  '10s': 10_000,
  '1m': 60_000,
  '10m': 600_000,
}

type Store = {
  ready: boolean
  problem: 'blocked' | 'damaged' | null
  locked: boolean
  accounts: Account[]
  settings: Settings
  toast: string | null
  showToast: (message: string) => void
  addDrafts: (drafts: AccountDraft[]) => { added: number; skipped: number; ids: string[]; failed: boolean }
  updateAccount: (id: string, patch: Partial<Pick<Account, 'issuer' | 'label' | 'pinned'>>) => void
  removeAccount: (id: string) => void
  move: (id: string, direction: -1 | 1) => void
  unlock: (pin: string) => Promise<boolean>
  enablePrivacy: (pin: string) => Promise<void>
  disablePrivacy: () => void
  setLockTimeout: (timeout: LockTimeout) => void
  lock: () => void
  erase: () => void
}

export const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(loadState)
  const [problem, setProblem] = useState(loaded.problem)
  const [locked, setLocked] = useState(loaded.locked)
  const [accounts, setAccounts] = useState<Account[]>(loaded.accounts)
  const [settings, setSettings] = useState<Settings>(loaded.settings)
  const [toast, setToast] = useState<string | null>(null)
  const accountsRef = useRef(loaded.accounts)
  const savedRef = useRef(loaded.accounts)
  const settingsRef = useRef(loaded.settings)
  const keyRef = useRef<CryptoKey | null>(null)
  const saltRef = useRef<Uint8Array | null>(null)
  const writeQueue = useRef(Promise.resolve())
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    accountsRef.current = accounts
  }, [accounts])

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const remember = useCallback(() => {
    void navigator.storage?.persist?.()
  }, [])

  const commit = useCallback((next: Account[]): boolean => {
    const key = keyRef.current
    const salt = saltRef.current
    if (key && salt) {
      accountsRef.current = next
      setAccounts(next)
      const snapshot = next
      writeQueue.current = writeQueue.current.then(async () => {
        try {
          await encryptAndSave(snapshot, key, salt)
          savedRef.current = snapshot
          remember()
        } catch {
          if (accountsRef.current === snapshot) {
            accountsRef.current = savedRef.current
            setAccounts(savedRef.current)
          }
          showToast('Could not save your accounts on this device.')
        }
      })
      return true
    }
    try {
      savePlain(next)
    } catch {
      showToast('Could not save your accounts on this device.')
      return false
    }
    savedRef.current = next
    accountsRef.current = next
    setAccounts(next)
    remember()
    return true
  }, [remember, showToast])

  const addDrafts = useCallback((drafts: AccountDraft[]) => {
    const next = accountsRef.current.slice()
    let order = next.reduce((max, account) => Math.max(max, account.order), 0)
    const ids: string[] = []
    let skipped = 0
    for (const draft of drafts) {
      const secret = normalizeSecret(draft.secret)
      const duplicate = next.some(
        (account) =>
          normalizeSecret(account.secret) === secret &&
          account.issuer.trim().toLowerCase() === draft.issuer.trim().toLowerCase() &&
          account.label.trim().toLowerCase() === draft.label.trim().toLowerCase(),
      )
      if (duplicate) {
        skipped += 1
        continue
      }
      order += 1
      const id = crypto.randomUUID()
      ids.push(id)
      next.push({
        id,
        issuer: draft.issuer.trim(),
        label: draft.label.trim(),
        secret,
        algorithm: draft.algorithm,
        digits: draft.digits,
        period: draft.period,
        pinned: false,
        order,
        createdAt: Date.now(),
      })
    }
    if (ids.length === 0) return { added: 0, skipped, ids, failed: false }
    if (!commit(next)) return { added: 0, skipped, ids: [], failed: true }
    return { added: ids.length, skipped, ids, failed: false }
  }, [commit])

  const updateAccount = useCallback((id: string, patch: Partial<Pick<Account, 'issuer' | 'label' | 'pinned'>>) => {
    commit(
      accountsRef.current.map((account) =>
        account.id === id
          ? {
              ...account,
              ...patch,
              issuer: patch.issuer === undefined ? account.issuer : patch.issuer.trim().slice(0, 80),
              label: patch.label === undefined ? account.label : patch.label.trim().slice(0, 80),
            }
          : account,
      ),
    )
  }, [commit])

  const removeAccount = useCallback((id: string) => {
    commit(accountsRef.current.filter((account) => account.id !== id))
  }, [commit])

  const move = useCallback((id: string, direction: -1 | 1) => {
    commit(moveAccount(accountsRef.current, id, direction))
  }, [commit])

  const unlock = useCallback(async (pin: string) => {
    try {
      const opened = await unlockVault(pin)
      keyRef.current = opened.key
      saltRef.current = opened.salt
      accountsRef.current = opened.accounts
      setAccounts(opened.accounts)
      setLocked(false)
      return true
    } catch {
      return false
    }
  }, [])

  const enablePrivacy = useCallback(async (pin: string) => {
    await writeQueue.current
    const opened = await protect(accountsRef.current, pin)
    keyRef.current = opened.key
    saltRef.current = opened.salt
    savedRef.current = accountsRef.current
    const next = { ...settingsRef.current, privacyEnabled: true }
    settingsRef.current = next
    setSettings(next)
    saveSettings(next)
    remember()
  }, [remember])

  const disablePrivacy = useCallback(() => {
    writeQueue.current = writeQueue.current.then(() => {
      try {
        savePlain(accountsRef.current)
      } catch {
        showToast('Could not turn off the privacy screen.')
        return
      }
      keyRef.current = null
      saltRef.current = null
      savedRef.current = accountsRef.current
      const next = { ...settingsRef.current, privacyEnabled: false }
      settingsRef.current = next
      setSettings(next)
      saveSettings(next)
    })
  }, [showToast])

  const setLockTimeout = useCallback((lockTimeout: LockTimeout) => {
    const next = { ...settingsRef.current, lockTimeout }
    settingsRef.current = next
    setSettings(next)
    try {
      saveSettings(next)
    } catch {
      showToast('Could not save that setting.')
    }
  }, [showToast])

  const lock = useCallback(() => {
    if (!settings.privacyEnabled) return
    keyRef.current = null
    saltRef.current = null
    accountsRef.current = []
    setAccounts([])
    setLocked(true)
  }, [settings.privacyEnabled])

  const erase = useCallback(() => {
    writeQueue.current = writeQueue.current.then(() => {
      eraseAll()
      keyRef.current = null
      saltRef.current = null
      accountsRef.current = []
      savedRef.current = []
      setAccounts([])
      const next = { privacyEnabled: false, lockTimeout: 'immediate' as const }
      settingsRef.current = next
      setSettings(next)
      setLocked(false)
      setProblem(null)
    })
  }, [])

  useEffect(() => {
    if (!settings.privacyEnabled || locked) return
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now()
        return
      }
      if (Date.now() - hiddenAt >= TIMEOUT_MS[settings.lockTimeout]) lock()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [settings.privacyEnabled, settings.lockTimeout, locked, lock])

  const value = useMemo<Store>(
    () => ({
      ready: true,
      problem,
      locked,
      accounts,
      settings,
      toast,
      showToast,
      addDrafts,
      updateAccount,
      removeAccount,
      move,
      unlock,
      enablePrivacy,
      disablePrivacy,
      setLockTimeout,
      lock,
      erase,
    }),
    [
      problem,
      locked,
      accounts,
      settings,
      toast,
      showToast,
      addDrafts,
      updateAccount,
      removeAccount,
      move,
      unlock,
      enablePrivacy,
      disablePrivacy,
      setLockTimeout,
      lock,
      erase,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}


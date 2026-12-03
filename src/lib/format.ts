import type { Account } from './types.ts'

const PALETTE = [
  '#1a73e8',
  '#c5221f',
  '#e37400',
  '#188038',
  '#9334e6',
  '#007b83',
  '#d01884',
  '#1967d2',
  '#b06000',
  '#0d904f',
  '#7b1fa2',
  '#3949ab',
]

export function accountTitle(account: Pick<Account, 'issuer' | 'label'>): string {
  return account.issuer.trim() || account.label.trim() || 'Account'
}

export function accountSubtitle(account: Pick<Account, 'issuer' | 'label'>): string {
  const issuer = account.issuer.trim()
  const label = account.label.trim()
  if (issuer && label && label.toLowerCase() !== issuer.toLowerCase()) return label
  return ''
}

export function avatarLetter(account: Pick<Account, 'issuer' | 'label'>): string {
  const source = accountTitle(account)
  const char = Array.from(source)[0] ?? '?'
  return char.toLocaleUpperCase()
}

export function avatarColor(account: Pick<Account, 'issuer' | 'label'>): string {
  const seed = `${account.issuer}|${account.label}`.toLowerCase()
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return PALETTE[hash % PALETTE.length] ?? PALETTE[0]
}

export function formatCode(code: string): { lead: string; tail: string } {
  const mid = Math.ceil(code.length / 2)
  return { lead: code.slice(0, mid), tail: code.slice(mid) }
}

export function sortAccounts(accounts: Account[]): Account[] {
  return accounts.slice().sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.order - a.order
  })
}

export function filterAccounts(accounts: Account[], query: string): Account[] {
  const q = query.trim().toLowerCase()
  const sorted = sortAccounts(accounts)
  if (!q) return sorted
  return sorted
    .map((account) => ({ account, rank: matchRank(account, q) }))
    .filter((item) => item.rank < 9)
    .sort((a, b) => a.rank - b.rank || a.account.order - b.account.order)
    .map((item) => item.account)
}

function matchRank(account: Account, query: string): number {
  const title = accountTitle(account).toLowerCase()
  const label = account.label.toLowerCase()
  const issuer = account.issuer.toLowerCase()
  if (title.startsWith(query) || issuer.startsWith(query)) return 0
  if (title.includes(query) || issuer.includes(query)) return 1
  if (label.startsWith(query)) return 2
  if (label.includes(query)) return 3
  return 9
}

export function moveAccount(accounts: Account[], id: string, direction: -1 | 1): Account[] {
  const visual = sortAccounts(accounts)
  const index = visual.findIndex((account) => account.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= visual.length) return accounts
  if (visual[index]?.pinned !== visual[target]?.pinned) return accounts

  const next = visual.slice()
  const [item] = next.splice(index, 1)
  if (!item) return accounts
  next.splice(target, 0, item)

  const pinned = next.filter((account) => account.pinned)
  const rest = next.filter((account) => !account.pinned)
  const orders = new Map<string, number>()
  pinned.forEach((account, itemIndex) => orders.set(account.id, pinned.length - itemIndex))
  rest.forEach((account, itemIndex) => orders.set(account.id, rest.length - itemIndex))

  return accounts.map((account) => {
    const order = orders.get(account.id)
    return order === undefined ? account : { ...account, order }
  })
}

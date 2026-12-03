import { Icon } from './Icons.tsx'
import { Mark } from './Logo.tsx'

type SearchBarProps = {
  query: string
  onQuery: (value: string) => void
  onMenu: () => void
  onDevice: () => void
}

export function SearchBar({ query, onQuery, onMenu, onDevice }: SearchBarProps) {
  return (
    <div className="search glass-hit">
      <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={onMenu}>
        <Icon name="menu" />
      </button>
      <Icon name="search" />
      <input
        id="account-search"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder="Search accounts"
        aria-label="Search accounts"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      {query ? (
        <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => onQuery('')}>
          <Icon name="close" />
        </button>
      ) : (
        <button type="button" className="device-btn" aria-label="Codes stay on this device" onClick={onDevice}>
          <Icon name="cloud" size={20} />
          <span className="device-mark">
            <Mark size={18} />
          </span>
        </button>
      )}
    </div>
  )
}

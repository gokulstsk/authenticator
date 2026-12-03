import { useContext } from 'react'
import { StoreContext } from './store.tsx'

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('Store missing')
  return store
}

import { useEffect, useState } from 'react'

const STORAGE_KEY = 'authenticator.glass'

export function useGlassTint(): [number, (value: number) => void] {
  const [tint, setTint] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved == null || saved.trim() === '') return 46
      const value = Number(saved)
      return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 46
    } catch {
      return 46
    }
  })

  useEffect(() => {
    document.documentElement.style.setProperty('--glass-tint', String(tint))
    try {
      localStorage.setItem(STORAGE_KEY, String(tint))
    } catch {
      // Appearance still applies for this visit when storage is blocked.
    }
  }, [tint])

  return [tint, setTint]
}

export function LiquidGlass() {
  useEffect(() => {
    const root = document.documentElement
    let frame = 0
    let x = 62
    let y = 18
    const paint = () => {
      frame = 0
      root.style.setProperty('--px', x.toFixed(1))
      root.style.setProperty('--py', y.toFixed(1))
    }
    const queue = () => {
      if (!frame) frame = window.requestAnimationFrame(paint)
    }
    const onPointer = (event: PointerEvent) => {
      x = (event.clientX / window.innerWidth) * 100
      y = (event.clientY / window.innerHeight) * 100
      queue()
      const node = event.target instanceof Element ? event.target.closest('.glass-hit') : null
      if (node instanceof HTMLElement) {
        const rect = node.getBoundingClientRect()
        node.style.setProperty('--hx', `${event.clientX - rect.left}px`)
        node.style.setProperty('--hy', `${event.clientY - rect.top}px`)
      }
    }
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.gamma == null) return
      x = Math.min(100, Math.max(0, 50 + event.gamma))
      y = Math.min(100, Math.max(0, 42 + (event.beta ?? 0) * 0.4))
      queue()
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('deviceorientation', onTilt)
    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('deviceorientation', onTilt)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return null
}

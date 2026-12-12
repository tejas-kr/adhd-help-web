import { useEffect, useState } from 'react'

export type WakeLockStatus = 'idle' | 'active' | 'unsupported' | 'denied'

/**
 * Keeps the screen awake while a session is active.
 *
 * The Wake Lock API is released automatically when the document is hidden.
 * We re-request it when the user returns, because reading the lock again
 * after a visibility change is the only reliable cross-browser pattern.
 */
export function useWakeLock(enabled: boolean): WakeLockStatus {
  const [status, setStatus] = useState<WakeLockStatus>('idle')
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator

  useEffect(() => {
    if (!enabled || !supported) return

    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    const request = async () => {
      if (cancelled || document.visibilityState !== 'visible') return
      try {
        sentinel = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void sentinel.release()
          return
        }
        setStatus('active')
        sentinel.addEventListener('release', () => {
          if (!cancelled) sentinel = null
        })
      } catch {
        if (!cancelled) setStatus('denied')
      }
    }

    void request()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !sentinel) {
        void request()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibility)
      if (sentinel) {
        void sentinel.release()
        sentinel = null
      }
      setStatus('idle')
    }
  }, [enabled, supported])

  if (!supported) return enabled ? 'unsupported' : 'idle'
  return status
}

import { useEffect, type ReactNode } from 'react'
import { useFlowStore } from '../store/useFlowStore'
import { useHaptics } from '../hooks/useHaptics'
import { hapticService } from '../services/haptics/HapticService'

export function Providers({ children }: { children: ReactNode }) {
  const settings = useFlowStore((state) => state.settings)
  const bootstrap = useFlowStore((state) => state.bootstrap)
  const notice = useFlowStore((state) => state.notice)
  const setNotice = useFlowStore((state) => state.setNotice)

  useHaptics()

  useEffect(() => {
    bootstrap()
  }, [bootstrap])

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    document.documentElement.dataset.motion = settings.reduceMotion ? 'reduced' : 'full'

    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) {
      meta.content = settings.theme === 'lagoon' ? '#03100f' : '#050708'
    }
  }, [settings.theme, settings.reduceMotion])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(null), 4800)
    return () => window.clearTimeout(timeout)
  }, [notice, setNotice])

  useEffect(() => {
    return () => hapticService.stop()
  }, [])

  return (
    <>
      {children}
      {notice && (
        <div className="toast" role="status" aria-live="polite">
          {notice}
        </div>
      )}
    </>
  )
}

import { useEffect, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useFlowStore } from '../store/useFlowStore'
import { HomePage } from '../features/home/HomePage'
import { SessionPage } from '../features/session/SessionPage'
import { SummaryPage } from '../features/summary/SummaryPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { HistoryPage } from '../features/history/HistoryPage'

export function Router() {
  const screen = useFlowStore((state) => state.screen)
  const activeSession = useFlowStore((state) => state.activeSession)
  const settingsReducedMotion = useFlowStore((state) => state.settings.reduceMotion)
  const setScreen = useFlowStore((state) => state.setScreen)
  const systemReducedMotion = useReducedMotion()

  useEffect(() => {
    if (screen === 'session' && !activeSession) {
      setScreen('home')
    }
  }, [screen, activeSession, setScreen])

  let content: ReactNode
  switch (screen) {
    case 'session':
      content = activeSession ? <SessionPage /> : <HomePage />
      break
    case 'summary':
      content = <SummaryPage />
      break
    case 'settings':
      content = <SettingsPage />
      break
    case 'history':
      content = <HistoryPage />
      break
    case 'home':
    default:
      content = <HomePage />
      break
  }

  const reduceMotion = settingsReducedMotion || systemReducedMotion

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={screen}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        style={{ minHeight: '100dvh' }}
      >
        {content}
      </motion.div>
    </AnimatePresence>
  )
}

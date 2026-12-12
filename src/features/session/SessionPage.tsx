import { useCallback, useEffect, useRef, useState } from 'react'
import { useFlowStore } from '../../store/useFlowStore'
import { useHaptics } from '../../hooks/useHaptics'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { useWakeLock } from '../../hooks/useWakeLock'
import { elapsedMs } from '../../services/session/sessionMath'
import { formatClock } from '../../utils/format'
import { WorryStone } from '../worry-stone/WorryStone'
import { InfiniteDial } from '../infinite-dial/InfiniteDial'
import { SessionTimer } from './SessionTimer'
import { finishActiveSession } from './SessionController'
import {
  CloseIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  ShieldIcon,
  StopIcon,
} from '../../components/icons'

export function SessionPage() {
  const activeSession = useFlowStore((state) => state.activeSession)
  const settings = useFlowStore((state) => state.settings)
  const pauseSession = useFlowStore((state) => state.pauseSession)
  const resumeSession = useFlowStore((state) => state.resumeSession)
  const recovered = useFlowStore((state) => state.recovered)
  const dismissRecovery = useFlowStore((state) => state.dismissRecovery)
  const systemReducedMotion = usePrefersReducedMotion()
  const haptics = useHaptics()

  const [controlsOpen, setControlsOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | null>(null)
  const reminderShown = useRef<number>(0)

  const paused = Boolean(activeSession?.pausedAt)
  const wakeLock = useWakeLock(Boolean(activeSession) && !paused)

  const showToast = useCallback((message: string, duration = 4200) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => {
      setToast(null)
      toastTimer.current = null
    }, duration)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!recovered) return
    dismissRecovery()
    const timeout = window.setTimeout(
      () => showToast('Session recovered · your timer picked up where it left off', 5200),
      0,
    )
    return () => window.clearTimeout(timeout)
  }, [recovered, dismissRecovery, showToast])

  useEffect(() => {
    reminderShown.current = 0
  }, [activeSession?.id])

  useEffect(() => {
    if (!controlsOpen) return
    const timeout = window.setTimeout(() => setControlsOpen(false), 6500)
    return () => window.clearTimeout(timeout)
  }, [controlsOpen])

  useEffect(() => {
    if (!activeSession || activeSession.pausedAt || settings.reminderMinutes === 0) return

    const check = () => {
      const minutes = Math.floor(elapsedMs(activeSession) / 60_000)
      const target = settings.reminderMinutes
      if (minutes >= target && reminderShown.current !== target) {
        reminderShown.current = target
        showToast(`${target} minutes · still with us`)
      }
    }

    check()
    const interval = window.setInterval(check, 5000)
    return () => window.clearInterval(interval)
  }, [activeSession, settings.reminderMinutes, showToast])

  if (!activeSession) return null

  const reduceMotion = settings.reduceMotion || systemReducedMotion
  const dim = settings.dimScreen
  const fidgetProps = {
    sensitivity: settings.gestureSensitivity,
    reduceMotion,
    enabled: !paused,
  }

  const handleEnd = async () => {
    haptics.confirm()
    await finishActiveSession()
  }

  const handlePause = () => {
    haptics.confirm()
    setControlsOpen(false)
    pauseSession()
  }

  const handleResume = () => {
    haptics.confirm()
    resumeSession()
  }

  const wakeLockLabel =
    wakeLock === 'active'
      ? 'Screen wake lock active'
      : wakeLock === 'unsupported'
        ? 'Wake lock unavailable on this browser'
        : wakeLock === 'denied'
          ? 'Screen may dim · wake lock blocked'
          : 'Screen wake lock starting'

  return (
    <div className={`session ${dim ? 'is-dim' : ''}`}>
      <div className="session__ambient" />

      {activeSession.fidgetType === 'worry-stone' ? (
        <WorryStone {...fidgetProps} />
      ) : (
        <InfiniteDial {...fidgetProps} />
      )}

      <div className="session__vignette" aria-hidden />

      <div className="session__chrome">
        <button
          type="button"
          className="session-grip"
          aria-label={controlsOpen ? 'Hide session controls' : 'Show session controls'}
          aria-expanded={controlsOpen}
          onClick={() => setControlsOpen((open) => !open)}
        />
      </div>

      {controlsOpen && !paused && (
        <section className="session-panel" aria-label="Session controls">
          <div className="session-panel__top">
            <div className="timer-block">
              <span className="timer-label">Session</span>
              <span className="timer-value">
                <SessionTimer session={activeSession} />
              </span>
              <span className="timer-state">
                {settings.showSessionTimer ? 'Timer visible' : 'Timer hidden during interaction'}
              </span>
            </div>
            <button
              type="button"
              className="session-panel__close"
              aria-label="Hide session controls"
              onClick={() => setControlsOpen(false)}
            >
              <CloseIcon size={15} />
            </button>
          </div>

          <div className="session-panel__actions">
            <button type="button" className="session-action" onClick={handlePause}>
              <PauseIcon size={14} />
              Pause
            </button>
            <button
              type="button"
              className="session-action session-action--danger"
              onClick={() => void handleEnd()}
            >
              <StopIcon size={14} />
              End session
            </button>
          </div>

          <div className="session-note">
            <ShieldIcon size={13} />
            <span>
              {wakeLockLabel} · Haptics {haptics.isEnabled ? 'on' : 'off'} · Nothing leaves this
              device
            </span>
          </div>
        </section>
      )}

      {settings.showSessionTimer && !controlsOpen && !paused && (
        <div className="floating-timer" aria-hidden>
          <SessionTimer session={activeSession} />
        </div>
      )}

      {paused && (
        <div className="paused-layer">
          <div className="paused-card">
            <span className="summary__eyebrow">Session paused</span>
            <h2>Take a breath.</h2>
            <p>
              The timer is stopped at{' '}
              <strong style={{ color: 'var(--text-soft)', fontWeight: 500 }}>
                {formatClock(elapsedMs(activeSession) / 1000)}
              </strong>
              . Your fidget will wait.
            </p>
            <div className="paused-card__actions">
              <button
                type="button"
                className="primary-button"
                style={{ height: 48 }}
                onClick={handleResume}
              >
                <PlayIcon size={15} />
                Resume
              </button>
              <button
                type="button"
                className="secondary-button"
                style={{ width: '100%' }}
                onClick={() => void handleEnd()}
              >
                End session
              </button>
            </div>
            <div className="session-note" style={{ textAlign: 'left' }}>
              <InfoIcon size={13} />
              <span>Haptics are paused too. Your session is saved when it ends.</span>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="session-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}

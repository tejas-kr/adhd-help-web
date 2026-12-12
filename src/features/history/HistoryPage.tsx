import { useEffect, useState } from 'react'
import { useFlowStore } from '../../store/useFlowStore'
import { sessionRepository } from '../../services/storage/SessionRepository'
import type { MeetingSession } from '../../types'
import { formatDuration, formatRelativeDay, formatSessionTime, fidgetLabel } from '../../utils/format'
import { PageHeader } from '../../components/layout/PageHeader'
import { ArrowRightIcon, DialIcon, ShieldIcon, StoneIcon, TrashIcon } from '../../components/icons'

export function HistoryPage() {
  const setScreen = useFlowStore((state) => state.setScreen)
  const startSession = useFlowStore((state) => state.startSession)
  const setNotice = useFlowStore((state) => state.setNotice)

  const [sessions, setSessions] = useState<MeetingSession[]>([])
  const [loading, setLoading] = useState(true)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const stored = await sessionRepository.getAll()
        if (!cancelled) setSessions(stored)
      } catch {
        if (!cancelled) setNotice('Could not read session history on this device.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [setNotice])

  const totalSeconds = sessions.reduce((sum, session) => sum + session.durationSeconds, 0)
  const totalMinutes = totalSeconds / 60
  const totalTime =
    totalSeconds < 60
      ? `${totalSeconds}s`
      : totalMinutes < 60
        ? `${Math.round(totalMinutes)}m`
        : `${(totalMinutes / 60).toFixed(1)}h`
  const stoneCount = sessions.filter((session) => session.fidgetType === 'worry-stone').length
  const favourite =
    sessions.length === 0
      ? '—'
      : stoneCount >= sessions.length / 2
        ? 'Worry Stone'
        : 'Infinite Dial'

  const clearHistory = async () => {
    try {
      await sessionRepository.clear()
      setSessions([])
      setConfirmClear(false)
      setNotice('Session history cleared.')
    } catch {
      setNotice('Could not clear session history.')
    }
  }

  return (
    <div className="screen page">
      <PageHeader title="History" onBack={() => setScreen('home')} />

      <main className="page__body">
        <div className="page__intro">
          <h1>Sessions</h1>
          <p>Every session stays in this browser. No account, no sync, no server.</p>
        </div>

        <div className="history-stats" aria-label="Session statistics">
          <div className="stat-card">
            <span className="stat-card__value">{sessions.length}</span>
            <span className="stat-card__label">Sessions</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__value">{totalTime}</span>
            <span className="stat-card__label">Total time</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__value" style={{ fontSize: 13, paddingTop: 5 }}>
              {favourite}
            </span>
            <span className="stat-card__label">Most used</span>
          </div>
        </div>

        {loading ? (
          <div className="empty-state" aria-live="polite">
            <p>Loading sessions…</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__orb" aria-hidden />
            <h2>Nothing here yet</h2>
            <p>Your first session will appear here. It is stored only on this device.</p>
            <button
              type="button"
              className="primary-button"
              style={{ height: 48, marginTop: 12, maxWidth: 210 }}
              onClick={() => {
                startSession()
              }}
            >
              Start a session
              <ArrowRightIcon size={15} />
            </button>
          </div>
        ) : (
          <section aria-labelledby="session-list-title">
            <h2 className="sr-only" id="session-list-title">
              Previous sessions
            </h2>
            <div className="session-list">
              {sessions.map((session) => {
                const Icon = session.fidgetType === 'worry-stone' ? StoneIcon : DialIcon
                return (
                  <article className="session-card" key={session.id}>
                    <span className="session-card__icon" aria-hidden>
                      <Icon size={22} />
                    </span>
                    <div className="session-card__body">
                      <div className="session-card__title">{fidgetLabel(session.fidgetType)}</div>
                      <div className="session-card__meta">
                        {formatRelativeDay(session.startedAt)} · {formatSessionTime(session.startedAt)} ·{' '}
                        {session.hapticIntensity} haptics
                      </div>
                    </div>
                    <span className="session-card__duration">
                      {formatDuration(session.durationSeconds)}
                    </span>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {sessions.length > 0 && (
          <div style={{ paddingTop: 4 }}>
            {confirmClear ? (
              <div className="hint-pill" style={{ alignItems: 'center', gap: 10 }}>
                <span style={{ flex: 1 }}>
                  Clear all {sessions.length} sessions from this device?
                </span>
                <button type="button" className="danger-link" onClick={() => void clearHistory()}>
                  Clear
                </button>
                <button type="button" className="text-button" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="text-button danger-link"
                onClick={() => setConfirmClear(true)}
              >
                <TrashIcon size={13} />
                Clear session history
              </button>
            )}
          </div>
        )}

        <div className="settings-footer" style={{ marginTop: 'auto', paddingTop: 20 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldIcon size={12} />
            Private by default · Local-only storage
          </span>
        </div>
      </main>
    </div>
  )
}

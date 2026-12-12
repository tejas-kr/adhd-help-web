import { useState } from 'react'
import { useFlowStore } from '../../store/useFlowStore'
import { useHaptics } from '../../hooks/useHaptics'
import { saveSessionFeedback } from '../session/SessionController'
import { formatDuration, formatSessionDate, formatSessionTime, fidgetLabel } from '../../utils/format'
import type { SessionFeedback } from '../../types'
import { ArrowRightIcon, SparkIcon } from '../../components/icons'

type Rating = 1 | 2 | 3 | 4 | 5

const RATINGS: Rating[] = [1, 2, 3, 4, 5]

export function SummaryPage() {
  const session = useFlowStore((state) => state.lastSession)
  const setScreen = useFlowStore((state) => state.setScreen)
  const setNotice = useFlowStore((state) => state.setNotice)
  const haptics = useHaptics()

  const [engagement, setEngagement] = useState<Rating>(
    (session?.feedback?.engagement as Rating | undefined) ?? 3,
  )
  const [comfort, setComfort] = useState<Rating>(
    (session?.feedback?.comfort as Rating | undefined) ?? 3,
  )
  const [wouldUseAgain, setWouldUseAgain] = useState(
    session?.feedback?.wouldUseAgain ?? true,
  )
  const [saving, setSaving] = useState(false)

  if (!session) {
    return (
      <div className="screen page">
        <div className="page__body" style={{ justifyContent: 'center' }}>
          <div className="empty-state">
            <span className="empty-state__orb" aria-hidden />
            <h2>No session yet</h2>
            <p>Start a session to collect a summary.</p>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={() => setScreen('home')}
            style={{ marginTop: 12 }}
          >
            Back home
          </button>
        </div>
      </div>
    )
  }

  const save = async () => {
    setSaving(true)
    const feedback: SessionFeedback = { engagement, comfort, wouldUseAgain }
    try {
      await saveSessionFeedback(session, feedback)
      haptics.confirm()
      setNotice('Reflection saved to this device.')
      setScreen('home')
    } catch {
      setNotice('Could not save your reflection. Your session is still in history.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="screen page">
      <header className="page__header">
        <div className="brand">
          <span className="brand__mark" aria-hidden />
          <span className="brand__word">FLOW</span>
        </div>
      </header>

      <main className="page__body">
        <section className="summary__hero" aria-labelledby="summary-title">
          <span className="summary__eyebrow">
            <SparkIcon size={11} />
            Session complete
          </span>
          <h1 className="summary__duration" id="summary-title">
            {formatDuration(session.durationSeconds)}
          </h1>
          <p className="summary__meta">
            {fidgetLabel(session.fidgetType)} · {session.hapticIntensity} haptics
          </p>
          <p className="summary__meta">
            {formatSessionDate(session.startedAt)} · {formatSessionTime(session.startedAt)}
          </p>
        </section>

        <section className="summary__card" aria-labelledby="reflection-title">
          <h2 className="summary__card-title" id="reflection-title">
            Optional reflection
          </h2>
          <p className="summary__card-sub">
            A quick note on what worked. It stays on this device and helps you compare fidgets
            over time.
          </p>

          <div className="feedback-row">
            <span className="feedback-row__label">Engagement</span>
            <div className="rating" role="group" aria-label="Engagement, 1 to 5">
              {RATINGS.map((rating) => (
                <button
                  key={rating}
                  type="button"
                  aria-pressed={engagement === rating}
                  aria-label={`Engagement ${rating} out of 5`}
                  onClick={() => setEngagement(rating)}
                >
                  {rating}
                </button>
              ))}
            </div>
          </div>

          <div className="feedback-row">
            <span className="feedback-row__label">Comfort</span>
            <div className="rating" role="group" aria-label="Comfort, 1 to 5">
              {RATINGS.map((rating) => (
                <button
                  key={rating}
                  type="button"
                  aria-pressed={comfort === rating}
                  aria-label={`Comfort ${rating} out of 5`}
                  onClick={() => setComfort(rating)}
                >
                  {rating}
                </button>
              ))}
            </div>
          </div>

          <div className="feedback-row">
            <span className="feedback-row__label">Would use again?</span>
            <div className="choice-row" role="group" aria-label="Would use again">
              <button
                type="button"
                className="choice"
                aria-pressed={wouldUseAgain}
                onClick={() => setWouldUseAgain(true)}
              >
                Yes
              </button>
              <button
                type="button"
                className="choice"
                aria-pressed={!wouldUseAgain}
                onClick={() => setWouldUseAgain(false)}
              >
                No
              </button>
            </div>
          </div>
        </section>

        <div className="summary__actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => void save()}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save reflection'}
            <ArrowRightIcon size={15} />
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setScreen('home')}
            disabled={saving}
          >
            Skip · Back home
          </button>
        </div>
      </main>
    </div>
  )
}

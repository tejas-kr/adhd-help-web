import { useState } from 'react'
import { useFlowStore } from '../../store/useFlowStore'
import { useHaptics } from '../../hooks/useHaptics'
import { sessionRepository } from '../../services/storage/SessionRepository'
import type { HapticIntensity, ReminderMinutes, Theme } from '../../types'
import { PageHeader } from '../../components/layout/PageHeader'
import { SegmentedControl } from '../../components/controls/SegmentedControl'
import { Toggle } from '../../components/controls/Toggle'
import { Slider } from '../../components/controls/Slider'
import { InfoIcon, ShieldIcon, VibrateIcon } from '../../components/icons'

const HAPTIC_OPTIONS: { value: HapticIntensity; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'gentle', label: 'Gentle' },
]

const REMINDER_OPTIONS: { value: string; label: string }[] = [
  { value: '0', label: 'Off' },
  { value: '15', label: '15m' },
  { value: '30', label: '30m' },
  { value: '60', label: '60m' },
]

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: 'obsidian', label: 'Obsidian' },
  { value: 'lagoon', label: 'Lagoon' },
]

export function SettingsPage() {
  const settings = useFlowStore((state) => state.settings)
  const updateSettings = useFlowStore((state) => state.updateSettings)
  const setScreen = useFlowStore((state) => state.setScreen)
  const setNotice = useFlowStore((state) => state.setNotice)
  const haptics = useHaptics()

  const [confirmClear, setConfirmClear] = useState(false)

  const clearHistory = async () => {
    try {
      await sessionRepository.clear()
      setConfirmClear(false)
      setNotice('Session history cleared.')
    } catch {
      setNotice('Could not clear session history.')
    }
  }

  return (
    <div className="screen page">
      <PageHeader title="Settings" onBack={() => setScreen('home')} />

      <main className="page__body">
        <div className="page__intro">
          <h1>Make it yours.</h1>
          <p>Everything here is saved on this device only. No account or network needed.</p>
        </div>

        <section className="settings-group" aria-labelledby="haptics-title">
          <h2 className="settings-group__title" id="haptics-title">
            Haptics
          </h2>

          <div className="setting-row">
            <div className="setting-row__text">
              <div className="setting-row__title">Vibration feedback</div>
              <div className="setting-row__desc">Silent pulses while you interact</div>
            </div>
            <Toggle
              checked={settings.hapticsEnabled}
              onChange={(hapticsEnabled) => updateSettings({ hapticsEnabled })}
              label="Vibration feedback"
            />
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <div className="setting-row__title">Intensity</div>
              <div className="setting-row__desc">
                Gentle is stronger and more frequent. Subtle is softer and slower.
              </div>
            </div>
            <SegmentedControl
              options={HAPTIC_OPTIONS}
              value={settings.hapticIntensity}
              onChange={(hapticIntensity) => updateSettings({ hapticIntensity })}
              label="Haptic intensity"
              disabled={!settings.hapticsEnabled}
            />
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <div className="setting-row__title">Test vibration</div>
              <div className="setting-row__desc">
                {haptics.isSupported
                  ? 'Feel the current setting on this device'
                  : 'This browser does not expose the Vibration API'}
              </div>
            </div>
            <button
              type="button"
              className="secondary-button"
              style={{ height: 38, padding: '0 14px', fontSize: 11.5 }}
              disabled={!haptics.isSupported || !haptics.isEnabled}
              onClick={() => haptics.preview()}
            >
              <VibrateIcon size={14} />
              Test
            </button>
          </div>
        </section>

        {!haptics.isSupported && (
          <div className="hint-pill hint-pill--info">
            <InfoIcon size={14} />
            <span>
              Vibration is a progressive enhancement. On browsers without it, FLOW still works
              through touch and the animated fidget. Android support varies by device and browser.
            </span>
          </div>
        )}

        <section className="settings-group" aria-labelledby="session-title">
          <h2 className="settings-group__title" id="session-title">
            Session
          </h2>

          <div className="setting-row">
            <div className="setting-row__text">
              <div className="setting-row__title">Dim the screen</div>
              <div className="setting-row__desc">Lower luminance during a session</div>
            </div>
            <Toggle
              checked={settings.dimScreen}
              onChange={(dimScreen) => updateSettings({ dimScreen })}
              label="Dim the screen"
            />
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <div className="setting-row__title">Show session timer</div>
              <div className="setting-row__desc">Hidden by default during interaction</div>
            </div>
            <Toggle
              checked={settings.showSessionTimer}
              onChange={(showSessionTimer) => updateSettings({ showSessionTimer })}
              label="Show session timer"
            />
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <div className="setting-row__title">Silent reminder</div>
              <div className="setting-row__desc">
                A quiet on-screen note after this much time. No sounds.
              </div>
            </div>
            <SegmentedControl
              options={REMINDER_OPTIONS}
              value={String(settings.reminderMinutes)}
              onChange={(value) =>
                updateSettings({ reminderMinutes: Number(value) as ReminderMinutes })
              }
              label="Silent reminder"
            />
          </div>
        </section>

        <section className="settings-group" aria-labelledby="interaction-title">
          <h2 className="settings-group__title" id="interaction-title">
            Interaction
          </h2>

          <div className="setting-row setting-row--stacked">
            <div>
              <div className="setting-row__title">Gesture sensitivity</div>
              <div className="setting-row__desc">
                How far the stone moves, and how quickly the dial turns.
              </div>
            </div>
            <Slider
              value={settings.gestureSensitivity}
              min={0.6}
              max={1.6}
              step={0.05}
              onChange={(gestureSensitivity) => updateSettings({ gestureSensitivity })}
              label="Gesture sensitivity"
              valueLabel={`${settings.gestureSensitivity.toFixed(1)}×`}
            />
          </div>
        </section>

        <section className="settings-group" aria-labelledby="appearance-title">
          <h2 className="settings-group__title" id="appearance-title">
            Appearance
          </h2>

          <div className="setting-row setting-row--stacked">
            <div>
              <div className="setting-row__title">Theme</div>
              <div className="setting-row__desc">Both are built for low light.</div>
            </div>
            <SegmentedControl
              options={THEME_OPTIONS}
              value={settings.theme}
              onChange={(theme) => updateSettings({ theme })}
              label="Theme"
            />
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <div className="setting-row__title">Reduce motion</div>
              <div className="setting-row__desc">Calm the idle animation and ambient movement</div>
            </div>
            <Toggle
              checked={settings.reduceMotion}
              onChange={(reduceMotion) => updateSettings({ reduceMotion })}
              label="Reduce motion"
            />
          </div>
        </section>

        <section className="settings-group" aria-labelledby="data-title">
          <h2 className="settings-group__title" id="data-title">
            Data
          </h2>

          <div className="setting-row">
            <div className="setting-row__text">
              <div className="setting-row__title">Session history</div>
              <div className="setting-row__desc">Stored locally in this browser</div>
            </div>
            {confirmClear ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="danger-link" onClick={() => void clearHistory()}>
                  Confirm
                </button>
                <button type="button" className="text-button" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button type="button" className="text-button" onClick={() => setConfirmClear(true)}>
                Clear
              </button>
            )}
          </div>

          <div className="setting-row">
            <div className="setting-row__text">
              <div className="setting-row__title">Permissions</div>
              <div className="setting-row__desc">
                No microphone, camera, contacts, or location access
              </div>
            </div>
            <ShieldIcon size={18} style={{ color: 'var(--mint)', opacity: 0.55 }} />
          </div>
        </section>

        <div className="settings-footer">
          FLOW 1.0 · A sensory companion, not a medical device.
          <br />
          Built for quiet, eyes-free use. If it ever feels distracting, put it down.
        </div>
      </main>
    </div>
  )
}

import { useFlowStore } from '../../store/useFlowStore'
import { useHaptics } from '../../hooks/useHaptics'
import type { FidgetType, HapticIntensity } from '../../types'
import { DialIcon, HistoryIcon, SettingsIcon, SparkIcon, StoneIcon, VibrateIcon, ArrowRightIcon } from '../../components/icons'
import { SegmentedControl } from '../../components/controls/SegmentedControl'
import { AmbientOrb } from './components/AmbientOrb'

const FIDGETS: { value: FidgetType; name: string; meta: string; icon: typeof StoneIcon }[] = [
  { value: 'worry-stone', name: 'Worry Stone', meta: 'Drag · deform', icon: StoneIcon },
  { value: 'infinite-dial', name: 'Infinite Dial', meta: 'Rotate · tick', icon: DialIcon },
]

const HAPTIC_OPTIONS: { value: HapticIntensity; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'gentle', label: 'Gentle' },
]

export function HomePage() {
  const settings = useFlowStore((state) => state.settings)
  const setFidget = useFlowStore((state) => state.setFidget)
  const updateSettings = useFlowStore((state) => state.updateSettings)
  const startSession = useFlowStore((state) => state.startSession)
  const setScreen = useFlowStore((state) => state.setScreen)
  const haptics = useHaptics()

  const chooseFidget = (fidget: FidgetType) => {
    if (fidget === settings.selectedFidget) return
    setFidget(fidget)
    haptics.confirm()
  }

  const begin = () => {
    haptics.confirm()
    startSession()
  }

  return (
    <div className="screen home">
      <header className="home__header">
        <div className="brand">
          <span className="brand__mark" aria-hidden />
          <span className="brand__word">FLOW</span>
        </div>
        <button
          type="button"
          className="icon-button icon-button--ghost"
          aria-label="Session history"
          onClick={() => setScreen('history')}
        >
          <HistoryIcon size={19} />
        </button>
      </header>

      <main className="home__main">
        <section className="hero" aria-labelledby="home-title">
          <div className="hero__orb-wrap">
            <AmbientOrb />
          </div>
          <h1 id="home-title">
            Stay present.
            <br />
            <span>Keep your hands busy.</span>
          </h1>
          <p>Quiet tactile stimulation for meetings that ask a lot of your attention.</p>
        </section>

        <section aria-labelledby="fidget-label">
          <div className="section-heading">
            <span className="section-heading__label" id="fidget-label">
              Fidget
            </span>
            <span className="section-heading__value">Choose one</span>
          </div>
          <div className="fidget-grid" role="radiogroup" aria-labelledby="fidget-label">
            {FIDGETS.map((fidget) => {
              const Icon = fidget.icon
              const selected = settings.selectedFidget === fidget.value
              return (
                <button
                  key={fidget.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className="fidget-option"
                  onClick={() => chooseFidget(fidget.value)}
                >
                  <span className="fidget-option__top">
                    <span className="fidget-option__icon">
                      <Icon size={30} />
                    </span>
                    <span className="fidget-option__check" aria-hidden>
                      <SparkIcon size={11} />
                    </span>
                  </span>
                  <span>
                    <span className="fidget-option__name">{fidget.name}</span>
                    <span className="fidget-option__meta" style={{ display: 'block' }}>
                      {fidget.meta}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="quick-row" aria-label="Quick haptic setting">
          <span className="quick-row__label">
            <VibrateIcon size={16} />
            Haptics
          </span>
          <SegmentedControl
            options={HAPTIC_OPTIONS}
            value={settings.hapticIntensity}
            onChange={(hapticIntensity) => updateSettings({ hapticIntensity })}
            label="Haptic intensity"
            disabled={!settings.hapticsEnabled}
          />
        </section>

        <button type="button" className="primary-button" onClick={begin}>
          Start session
          <span className="primary-button__arrow" aria-hidden>
            <ArrowRightIcon size={16} />
          </span>
        </button>
      </main>

      <footer className="home__footer">
        <button type="button" className="text-button" onClick={() => setScreen('settings')}>
          <SettingsIcon size={15} />
          Settings
        </button>
        <span className="home__privacy">On-device only · No account</span>
      </footer>
    </div>
  )
}

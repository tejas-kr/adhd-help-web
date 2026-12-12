import type { HapticIntensity } from '../../types'

type VibratePattern = number | number[]

interface HapticProfile {
  pulseDuration: number
  pulseInterval: number
  tickDuration: number
  tickInterval: number
}

const PROFILES: Record<Exclude<HapticIntensity, 'off'>, HapticProfile> = {
  subtle: {
    pulseDuration: 6,
    pulseInterval: 500,
    tickDuration: 4,
    tickInterval: 150,
  },
  gentle: {
    pulseDuration: 10,
    pulseInterval: 330,
    tickDuration: 7,
    tickInterval: 90,
  },
}

/**
 * Thin wrapper around the Vibration API with rate limiting.
 *
 * The Vibration API is a progressive enhancement: it is unavailable on iOS,
 * may be ignored by desktop browsers, and can behave differently across
 * Android OEMs. Every call therefore fails silently.
 */
export class HapticService {
  private enabled = true
  private intensity: HapticIntensity = 'gentle'
  private lastPulseAt = Number.NEGATIVE_INFINITY
  private lastTickAt = Number.NEGATIVE_INFINITY
  private readonly vibrateFn?: (pattern: VibratePattern) => boolean

  constructor(vibrateFn?: (pattern: VibratePattern) => boolean) {
    if (vibrateFn) {
      this.vibrateFn = vibrateFn
      return
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      this.vibrateFn = (pattern) => {
        try {
          return navigator.vibrate(pattern)
        } catch {
          return false
        }
      }
    }
  }

  get isSupported(): boolean {
    return Boolean(this.vibrateFn)
  }

  get isEnabled(): boolean {
    return this.enabled && this.intensity !== 'off'
  }

  configure(enabled: boolean, intensity: HapticIntensity): void {
    this.enabled = enabled
    this.intensity = intensity

    if (!this.isEnabled) {
      this.stop()
    }
  }

  /** A soft pulse used for continuous movement such as the Worry Stone. */
  pulse(now = performance.now()): boolean {
    if (!this.isEnabled) return false

    const profile = PROFILES[this.intensity as Exclude<HapticIntensity, 'off'>]
    if (now - this.lastPulseAt < profile.pulseInterval) return false

    this.lastPulseAt = now
    return this.fire(profile.pulseDuration)
  }

  /** A tiny detent tick used for angular movement on the Infinite Dial. */
  tick(now = performance.now()): boolean {
    if (!this.isEnabled) return false

    const profile = PROFILES[this.intensity as Exclude<HapticIntensity, 'off'>]
    if (now - this.lastTickAt < profile.tickInterval) return false

    this.lastTickAt = now
    return this.fire(profile.tickDuration)
  }

  /** Confirmation feedback for a deliberate UI action. */
  confirm(): boolean {
    if (!this.isEnabled) return false
    return this.fire(this.intensity === 'subtle' ? 12 : 18)
  }

  /** Used by the settings screen to preview the current intensity. */
  preview(): boolean {
    if (!this.isEnabled) return false
    return this.fire(this.intensity === 'subtle' ? 10 : 16)
  }

  stop(): void {
    if (!this.vibrateFn) return
    try {
      this.vibrateFn(0)
    } catch {
      // Some browsers throw if vibration was never granted. Ignore.
    }
  }

  private fire(duration: number): boolean {
    if (!this.vibrateFn || !this.isEnabled) return false
    try {
      return this.vibrateFn(duration)
    } catch {
      return false
    }
  }
}

export const hapticService = new HapticService()

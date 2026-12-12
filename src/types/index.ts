export const FIDGET_TYPES = ['worry-stone', 'infinite-dial'] as const
export type FidgetType = (typeof FIDGET_TYPES)[number]

export const HAPTIC_INTENSITIES = ['off', 'subtle', 'gentle'] as const
export type HapticIntensity = (typeof HAPTIC_INTENSITIES)[number]

export const REMINDER_OPTIONS = [0, 15, 30, 60] as const
export type ReminderMinutes = (typeof REMINDER_OPTIONS)[number]

export type Theme = 'obsidian' | 'lagoon'

export type AppScreen = 'home' | 'session' | 'summary' | 'settings' | 'history'

export interface FlowSettings {
  selectedFidget: FidgetType
  hapticIntensity: HapticIntensity
  hapticsEnabled: boolean
  dimScreen: boolean
  showSessionTimer: boolean
  gestureSensitivity: number
  theme: Theme
  reminderMinutes: ReminderMinutes
  reduceMotion: boolean
}

export interface SessionFeedback {
  engagement: 1 | 2 | 3 | 4 | 5
  comfort: 1 | 2 | 3 | 4 | 5
  wouldUseAgain: boolean
}

export interface MeetingSession {
  id: string
  startedAt: number
  endedAt: number
  durationSeconds: number
  fidgetType: FidgetType
  hapticIntensity: HapticIntensity
  feedback?: SessionFeedback
}

export interface ActiveSession {
  id: string
  startedAt: number
  fidgetType: FidgetType
  hapticIntensity: HapticIntensity
  pausedAt?: number
  pausedTotalMs: number
}

export const DEFAULT_SETTINGS: FlowSettings = {
  selectedFidget: 'worry-stone',
  hapticIntensity: 'gentle',
  hapticsEnabled: true,
  dimScreen: true,
  showSessionTimer: false,
  gestureSensitivity: 1,
  theme: 'obsidian',
  reminderMinutes: 0,
  reduceMotion: false,
}

export const MAX_RECOVERY_AGE_MS = 12 * 60 * 60 * 1000

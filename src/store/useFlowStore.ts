import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  DEFAULT_SETTINGS,
  MAX_RECOVERY_AGE_MS,
  type ActiveSession,
  type AppScreen,
  type FidgetType,
  type FlowSettings,
  type MeetingSession,
} from '../types'
import { finalizeSession } from '../services/session/sessionMath'

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

interface FlowState {
  screen: AppScreen
  settings: FlowSettings
  activeSession: ActiveSession | null
  lastSession: MeetingSession | null
  recovered: boolean
  bootstrapped: boolean
  notice: string | null
  setScreen: (screen: AppScreen) => void
  setFidget: (fidget: FidgetType) => void
  updateSettings: (patch: Partial<FlowSettings>) => void
  startSession: () => void
  pauseSession: () => void
  resumeSession: () => void
  endSession: () => MeetingSession | null
  setLastSession: (session: MeetingSession) => void
  bootstrap: () => void
  setNotice: (notice: string | null) => void
  dismissRecovery: () => void
}

export const useFlowStore = create<FlowState>()(
  persist(
    (set, get) => ({
      screen: 'home',
      settings: DEFAULT_SETTINGS,
      activeSession: null,
      lastSession: null,
      recovered: false,
      bootstrapped: false,
      notice: null,

      setScreen: (screen) => set({ screen }),

      setFidget: (selectedFidget) =>
        set((state) => ({
          settings: { ...state.settings, selectedFidget },
        })),

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),

      startSession: () => {
        const { activeSession, settings } = get()
        if (activeSession) {
          set({ screen: 'session' })
          return
        }

        set({
          activeSession: {
            id: createId(),
            startedAt: Date.now(),
            fidgetType: settings.selectedFidget,
            hapticIntensity: settings.hapticIntensity,
            pausedTotalMs: 0,
          },
          screen: 'session',
          recovered: false,
          notice: null,
        })
      },

      pauseSession: () => {
        const { activeSession } = get()
        if (!activeSession || activeSession.pausedAt) return
        set({
          activeSession: { ...activeSession, pausedAt: Date.now() },
        })
      },

      resumeSession: () => {
        const { activeSession } = get()
        if (!activeSession?.pausedAt) return
        const now = Date.now()
        set({
          activeSession: {
            ...activeSession,
            pausedAt: undefined,
            pausedTotalMs: activeSession.pausedTotalMs + (now - activeSession.pausedAt),
          },
        })
      },

      endSession: () => {
        const { activeSession } = get()
        if (!activeSession) return null

        const finished = finalizeSession(activeSession)
        set({
          activeSession: null,
          lastSession: finished,
          screen: 'summary',
          recovered: false,
          notice: null,
        })
        return finished
      },

      setLastSession: (lastSession) => set({ lastSession }),

      bootstrap: () => {
        if (get().bootstrapped) return
        const { activeSession } = get()

        if (!activeSession) {
          set({ bootstrapped: true })
          return
        }

        const age = Date.now() - activeSession.startedAt
        if (age > MAX_RECOVERY_AGE_MS) {
          set({
            bootstrapped: true,
            activeSession: null,
            screen: 'home',
            notice: 'An unfinished session was cleared.',
          })
          return
        }

        set({
          bootstrapped: true,
          screen: 'session',
          recovered: true,
        })
      },

      setNotice: (notice) => set({ notice }),

      dismissRecovery: () => set({ recovered: false }),
    }),
    {
      name: 'flow.state.v1',
      version: 1,
      partialize: (state) => ({
        settings: state.settings,
        activeSession: state.activeSession,
        lastSession: state.lastSession,
      }),
      merge: (persisted, current) => {
        const stored = persisted as Partial<FlowState> | undefined
        return {
          ...current,
          ...stored,
          settings: { ...DEFAULT_SETTINGS, ...(stored?.settings ?? {}) },
          screen: 'home',
          bootstrapped: false,
          recovered: false,
          notice: null,
        }
      },
    },
  ),
)

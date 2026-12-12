import type { ActiveSession, MeetingSession } from '../../types'

export function elapsedMs(session: ActiveSession, now = Date.now()): number {
  const end = session.pausedAt ?? now
  return Math.max(0, end - session.startedAt - session.pausedTotalMs)
}

export function finalizeSession(
  session: ActiveSession,
  endedAt = Date.now(),
): MeetingSession {
  const effectiveEnd = session.pausedAt ?? endedAt
  return {
    id: session.id,
    startedAt: session.startedAt,
    endedAt,
    durationSeconds: Math.max(1, Math.round(elapsedMs(session, effectiveEnd) / 1000)),
    fidgetType: session.fidgetType,
    hapticIntensity: session.hapticIntensity,
  }
}

import type { MeetingSession, SessionFeedback } from '../../types'
import { sessionRepository } from '../../services/storage/SessionRepository'
import { useFlowStore } from '../../store/useFlowStore'

export async function finishActiveSession(): Promise<MeetingSession | null> {
  const finished = useFlowStore.getState().endSession()
  if (!finished) return null

  try {
    await sessionRepository.save(finished)
  } catch {
    useFlowStore
      .getState()
      .setNotice('Session ended, but it could not be saved to history.')
  }

  return finished
}

export async function saveSessionFeedback(
  session: MeetingSession,
  feedback: SessionFeedback,
): Promise<MeetingSession> {
  const updated: MeetingSession = { ...session, feedback }
  await sessionRepository.save(updated)
  useFlowStore.getState().setLastSession(updated)
  return updated
}

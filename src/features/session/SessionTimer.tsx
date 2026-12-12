import { useEffect, useState } from 'react'
import type { ActiveSession } from '../../types'
import { elapsedMs } from '../../services/session/sessionMath'
import { formatClock } from '../../utils/format'

interface SessionTimerProps {
  session: ActiveSession
}

export function SessionTimer({ session }: SessionTimerProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (session.pausedAt) return
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [session.pausedAt, session.startedAt, session.pausedTotalMs])

  return <>{formatClock(elapsedMs(session, now) / 1000)}</>
}

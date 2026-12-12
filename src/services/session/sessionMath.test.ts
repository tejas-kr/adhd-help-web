import { describe, expect, it } from 'vitest'
import type { ActiveSession } from '../../types'
import { elapsedMs, finalizeSession } from './sessionMath'

function session(patch: Partial<ActiveSession> = {}): ActiveSession {
  return {
    id: 's1',
    startedAt: 1_000,
    fidgetType: 'worry-stone',
    hapticIntensity: 'gentle',
    pausedTotalMs: 0,
    ...patch,
  }
}

describe('sessionMath', () => {
  it('measures elapsed wall time', () => {
    expect(elapsedMs(session(), 61_000)).toBe(60_000)
  })

  it('subtracts paused time', () => {
    expect(elapsedMs(session({ pausedTotalMs: 15_000 }), 61_000)).toBe(45_000)
  })

  it('stops the clock while paused', () => {
    const paused = session({ pausedAt: 31_000 })
    expect(elapsedMs(paused, 120_000)).toBe(30_000)
  })

  it('finalizes to whole seconds with at least one second', () => {
    const finished = finalizeSession(session(), 61_000)
    expect(finished.durationSeconds).toBe(60)
    expect(finished.endedAt).toBe(61_000)
    expect(finished.feedback).toBeUndefined()

    const tiny = finalizeSession(session(), 1_100)
    expect(tiny.durationSeconds).toBe(1)
  })

  it('uses the pause moment when ending a paused session', () => {
    const finished = finalizeSession(session({ pausedAt: 31_000, pausedTotalMs: 5_000 }), 90_000)
    expect(finished.durationSeconds).toBe(25)
  })
})

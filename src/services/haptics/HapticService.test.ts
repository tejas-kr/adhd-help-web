import { describe, expect, it } from 'vitest'
import { HapticService } from './HapticService'

function createService() {
  const calls: number[] = []
  const service = new HapticService((pattern) => {
    calls.push(Array.isArray(pattern) ? -1 : pattern)
    return true
  })
  return { service, calls }
}

describe('HapticService', () => {
  it('rate-limits movement pulses', () => {
    const { service, calls } = createService()
    service.configure(true, 'gentle')

    expect(service.pulse(1000)).toBe(true)
    expect(service.pulse(1100)).toBe(false)
    expect(service.pulse(1200)).toBe(false)
    expect(service.pulse(1400)).toBe(true)
    expect(calls).toHaveLength(2)
  })

  it('uses a slower cadence for subtle haptics', () => {
    const { service } = createService()
    service.configure(true, 'subtle')

    expect(service.pulse(1000)).toBe(true)
    expect(service.pulse(1200)).toBe(false)
    expect(service.pulse(1501)).toBe(true)
  })

  it('rate-limits dial ticks independently from stone pulses', () => {
    const { service } = createService()
    service.configure(true, 'gentle')

    expect(service.pulse(1000)).toBe(true)
    expect(service.tick(1000)).toBe(true)
    expect(service.tick(1050)).toBe(false)
    expect(service.tick(1100)).toBe(true)
  })

  it('does nothing when disabled or off', () => {
    const { service, calls } = createService()
    service.configure(false, 'gentle')
    expect(service.pulse(1000)).toBe(false)
    expect(service.tick(1000)).toBe(false)
    expect(service.confirm()).toBe(false)

    service.configure(true, 'off')
    expect(service.pulse(2000)).toBe(false)
    expect(calls.every((call) => call === 0)).toBe(true)
  })

  it('stops vibration when disabled', () => {
    const { service, calls } = createService()
    service.configure(true, 'gentle')
    service.configure(false, 'gentle')
    expect(calls).toContain(0)
  })
})

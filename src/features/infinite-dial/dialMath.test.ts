import { describe, expect, it } from 'vitest'
import { degreesToRadians, normalizeAngleDelta, pointerAngle } from './dialMath'
import { DialPhysics } from './dialPhysics'

describe('dialMath', () => {
  it('normalizes deltas across the 0/360 boundary', () => {
    expect(normalizeAngleDelta(0.1 - 6.2)).toBeCloseTo(0.1 - 6.2 + Math.PI * 2, 6)
    expect(normalizeAngleDelta(6.2 - 0.1)).toBeCloseTo(6.2 - 0.1 - Math.PI * 2, 6)
    expect(normalizeAngleDelta(0)).toBe(0)
  })

  it('computes pointer angle relative to the dial center', () => {
    expect(pointerAngle(100, 50, 50, 50)).toBeCloseTo(0)
    expect(pointerAngle(50, 100, 50, 50)).toBeCloseTo(Math.PI / 2)
    expect(pointerAngle(0, 50, 50, 50)).toBeCloseTo(Math.PI)
  })

  it('converts degrees to radians', () => {
    expect(degreesToRadians(180)).toBeCloseTo(Math.PI)
    expect(degreesToRadians(22)).toBeCloseTo(0.38397, 4)
  })
})

describe('DialPhysics', () => {
  it('accumulates rotation in both directions without jumping', () => {
    const dial = new DialPhysics()
    dial.begin(6.2, 0)
    dial.move(0.1, 16)
    expect(dial.pose.rotation).toBeGreaterThan(0)
    expect(dial.pose.rotation).toBeLessThan(0.3)

    dial.move(6.2, 32)
    expect(dial.pose.rotation).toBeCloseTo(0, 5)
  })

  it('emits detents after the configured angular interval', () => {
    const dial = new DialPhysics()
    dial.begin(0, 0)
    let ticks = 0
    for (let i = 1; i <= 20; i += 1) {
      const result = dial.move(i * 0.05, i * 16)
      ticks += result.ticks
    }
    expect(ticks).toBeGreaterThanOrEqual(2)
    expect(dial.pose.tickFlash).toBe(1)
  })

  it('keeps rotating briefly after release, then settles', () => {
    const dial = new DialPhysics()
    dial.begin(0, 0)
    dial.move(0.5, 16)
    const rotationAtRelease = dial.pose.rotation
    dial.end()

    for (let i = 0; i < 240; i += 1) {
      dial.step(1 / 60)
    }

    expect(dial.pose.rotation).toBeGreaterThan(rotationAtRelease)
    expect(dial.pose.velocity).toBe(0)
  })

  it('can re-anchor without rotating (center dead zone)', () => {
    const dial = new DialPhysics()
    dial.begin(0, 0)
    dial.reanchor(1.2, 16)
    expect(dial.pose.rotation).toBe(0)

    const result = dial.move(1.4, 32)
    expect(result.delta).toBeCloseTo(0.2, 6)
  })

  it('caps fling velocity from a fast flick', () => {
    const dial = new DialPhysics()
    dial.begin(0, 0)
    dial.move(Math.PI * 0.9, 8)
    expect(Math.abs(dial.pose.velocity)).toBeLessThanOrEqual(14)
  })

  it('scales movement by sensitivity', () => {
    const slow = new DialPhysics()
    slow.begin(0, 0)
    slow.move(1, 16, 0.6)

    const fast = new DialPhysics()
    fast.begin(0, 0)
    fast.move(1, 16, 1.6)

    expect(fast.pose.rotation).toBeGreaterThan(slow.pose.rotation)
  })
})

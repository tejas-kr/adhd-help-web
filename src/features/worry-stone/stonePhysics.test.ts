import { describe, expect, it } from 'vitest'
import { StonePhysics } from './stonePhysics'

describe('StonePhysics', () => {
  it('clamps the drag offset and tracks its direction', () => {
    const stone = new StonePhysics()
    stone.grab()
    stone.drag(1000, 0)

    expect(stone.pose.targetDeformation).toBe(1)
    expect(stone.angle).toBeCloseTo(0)
    expect(Math.hypot(stone.pose.x, stone.pose.y)).toBeLessThan(0.001)

    for (let i = 0; i < 120; i += 1) stone.step(1 / 60)
    expect(Math.hypot(stone.pose.x, stone.pose.y)).toBeLessThanOrEqual(36.01)
    expect(stone.pose.x).toBeGreaterThan(20)
  })

  it('increases movement with sensitivity', () => {
    const slow = new StonePhysics()
    slow.drag(20, 0, 0.6)

    const fast = new StonePhysics()
    fast.drag(20, 0, 1.6)

    for (let i = 0; i < 60; i += 1) {
      slow.step(1 / 60)
      fast.step(1 / 60)
    }

    expect(fast.pose.x).toBeGreaterThan(slow.pose.x)
  })

  it('returns to rest after release', () => {
    const stone = new StonePhysics()
    stone.grab()
    stone.drag(40, 20)
    for (let i = 0; i < 20; i += 1) stone.step(1 / 60)

    stone.release()
    for (let i = 0; i < 120; i += 1) stone.step(1 / 60)

    expect(Math.hypot(stone.pose.x, stone.pose.y)).toBeLessThan(0.2)
    expect(stone.pose.deformation).toBeLessThan(0.01)
    expect(stone.pose.vx).toBeLessThan(0.5)
  })

  it('resets cleanly', () => {
    const stone = new StonePhysics()
    stone.grab()
    stone.drag(30, 30)
    stone.step(1 / 60)
    stone.reset()

    expect(stone.pose.x).toBe(0)
    expect(stone.pose.y).toBe(0)
    expect(stone.pose.deformation).toBe(0)
    expect(stone.pressed).toBe(false)
  })
})

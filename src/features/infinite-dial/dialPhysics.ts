import { degreesToRadians, normalizeAngleDelta } from './dialMath'

export interface DialPose {
  rotation: number
  velocity: number
  dragging: boolean
  tickFlash: number
}

export interface DialMoveResult {
  ticks: number
  delta: number
}

/**
 * Rotation model for the Infinite Dial.
 *
 * The angle is accumulated rather than wrapped, so the dial can rotate
 * forever. Angle deltas are normalized individually to avoid the jump at the
 * 0°/360° boundary. Haptic detents are counted by accumulated angular travel,
 * not by pointer events.
 */
export class DialPhysics {
  tickInterval = degreesToRadians(22)

  readonly pose: DialPose = {
    rotation: 0,
    velocity: 0,
    dragging: false,
    tickFlash: 0,
  }

  private lastAngle = 0
  private lastMoveAt = 0
  private tickRemainder = 0

  begin(angle: number, now = performance.now()): void {
    this.pose.dragging = true
    this.pose.velocity = 0
    this.lastAngle = angle
    this.lastMoveAt = now
    this.tickRemainder = 0
  }

  /** Move the angle reference without rotating the dial. */
  reanchor(angle: number, now = performance.now()): void {
    this.lastAngle = angle
    this.lastMoveAt = now
    this.pose.velocity = 0
  }

  move(angle: number, now = performance.now(), sensitivity = 1): DialMoveResult {
    if (!this.pose.dragging) return { ticks: 0, delta: 0 }

    const dt = Math.min(0.1, Math.max(0.008, (now - this.lastMoveAt) / 1000))
    const delta = normalizeAngleDelta(angle - this.lastAngle) * sensitivity
    this.lastAngle = angle
    this.lastMoveAt = now

    this.pose.rotation += delta

    const instantVelocity = Math.min(14, Math.max(-14, delta / dt))
    this.pose.velocity = this.pose.velocity * 0.58 + instantVelocity * 0.42

    this.tickRemainder += Math.abs(delta)
    let ticks = 0
    while (this.tickRemainder >= this.tickInterval) {
      this.tickRemainder -= this.tickInterval
      ticks += 1
    }

    if (ticks > 0) {
      this.pose.tickFlash = 1
    }

    return { ticks, delta }
  }

  end(): void {
    this.pose.dragging = false
    if (Math.abs(this.pose.velocity) < 0.08) {
      this.pose.velocity = 0
    }
  }

  step(dtSeconds: number): void {
    const dt = Math.min(0.034, Math.max(0.001, dtSeconds))

    if (!this.pose.dragging && this.pose.velocity !== 0) {
      this.pose.rotation += this.pose.velocity * dt
      this.pose.velocity *= Math.exp(-3.4 * dt)
      if (Math.abs(this.pose.velocity) < 0.025) {
        this.pose.velocity = 0
      }
    }

    if (this.pose.tickFlash > 0) {
      this.pose.tickFlash = Math.max(0, this.pose.tickFlash - dt * 3.6)
    }
  }

  reset(): void {
    this.pose.rotation = 0
    this.pose.velocity = 0
    this.pose.dragging = false
    this.pose.tickFlash = 0
    this.tickRemainder = 0
  }
}

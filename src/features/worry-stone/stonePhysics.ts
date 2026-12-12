export interface StonePose {
  x: number
  y: number
  vx: number
  vy: number
  deformation: number
  targetDeformation: number
}

const MAX_OFFSET = 36
const STIFFNESS = 190
const DAMPING = 20

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Small spring model for the Worry Stone.
 *
 * Pointer delta feeds a clamped target. The rendered blob follows that target
 * with a spring, which produces the soft lag and the slow return to rest.
 * Nothing here touches React state; the canvas reads the pose every frame.
 */
export class StonePhysics {
  pressed = false
  angle = -Math.PI / 2

  readonly pose: StonePose = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    deformation: 0,
    targetDeformation: 0,
  }

  private targetX = 0
  private targetY = 0

  grab(): void {
    this.pressed = true
  }

  drag(dx: number, dy: number, sensitivity = 1): void {
    const gain = 0.62 * sensitivity
    let x = this.targetX + dx * gain
    let y = this.targetY + dy * gain

    const magnitude = Math.hypot(x, y)
    if (magnitude > MAX_OFFSET) {
      const scale = MAX_OFFSET / magnitude
      x *= scale
      y *= scale
    }

    this.targetX = x
    this.targetY = y

    const dragMagnitude = Math.hypot(x, y)
    this.pose.targetDeformation = clamp(dragMagnitude / MAX_OFFSET, 0, 1)
    if (dragMagnitude > 0.4) {
      this.angle = Math.atan2(y, x)
    }
  }

  release(): void {
    this.pressed = false
    this.targetX = 0
    this.targetY = 0
    this.pose.targetDeformation = 0
  }

  step(dtSeconds: number): void {
    const dt = Math.min(0.034, Math.max(0.001, dtSeconds))
    const pose = this.pose

    const ax = (this.targetX - pose.x) * STIFFNESS - pose.vx * DAMPING
    const ay = (this.targetY - pose.y) * STIFFNESS - pose.vy * DAMPING

    pose.vx += ax * dt
    pose.vy += ay * dt
    pose.x += pose.vx * dt
    pose.y += pose.vy * dt

    const deformationEase = 1 - Math.exp(-12 * dt)
    pose.deformation += (pose.targetDeformation - pose.deformation) * deformationEase
  }

  reset(): void {
    this.pressed = false
    this.targetX = 0
    this.targetY = 0
    this.pose.x = 0
    this.pose.y = 0
    this.pose.vx = 0
    this.pose.vy = 0
    this.pose.deformation = 0
    this.pose.targetDeformation = 0
    this.angle = -Math.PI / 2
  }
}

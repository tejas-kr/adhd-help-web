export const TAU = Math.PI * 2

/** Normalize an angle difference to the range (-π, π]. */
export function normalizeAngleDelta(delta: number): number {
  return Math.atan2(Math.sin(delta), Math.cos(delta))
}

export function pointerAngle(
  x: number,
  y: number,
  centerX: number,
  centerY: number,
): number {
  return Math.atan2(y - centerY, x - centerX)
}

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

import { useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { hapticService } from '../../services/haptics/HapticService'
import { pointerAngle } from './dialMath'
import type { DialPhysics } from './dialPhysics'

interface UseDialGestureOptions {
  physics: DialPhysics
  enabled: boolean
  sensitivity: number
}

interface DialHandlers {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void
  onLostPointerCapture: (event: ReactPointerEvent<HTMLElement>) => void
  onContextMenu: (event: React.MouseEvent<HTMLElement>) => void
}

interface DialPoint {
  angle: number
  distance: number
}

// The center of the dial is a poor place to read an angle from: a one-pixel
// move can produce a huge angular jump. Ignore rotation inside this radius.
const CENTER_DEAD_ZONE = 26

export function useDialGesture({
  physics,
  enabled,
  sensitivity,
}: UseDialGestureOptions): DialHandlers {
  const activePointer = useRef<number | null>(null)

  useEffect(() => {
    if (!enabled) {
      activePointer.current = null
      physics.end()
    }
  }, [enabled, physics])

  useEffect(() => {
    return () => {
      physics.end()
      hapticService.stop()
    }
  }, [physics])

  const pointFor = (event: ReactPointerEvent<HTMLElement>): DialPoint => {
    const rect = event.currentTarget.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    return {
      angle: pointerAngle(event.clientX, event.clientY, centerX, centerY),
      distance: Math.hypot(event.clientX - centerX, event.clientY - centerY),
    }
  }

  const release = (event: ReactPointerEvent<HTMLElement>) => {
    if (activePointer.current !== event.pointerId) return
    activePointer.current = null
    physics.end()
    event.currentTarget.classList.remove('is-grabbed')

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId)
      } catch {
        // Capture may already have been lost.
      }
    }
  }

  return {
    onPointerDown: (event) => {
      if (!enabled || activePointer.current !== null) return
      if (event.pointerType === 'mouse' && event.button !== 0) return

      activePointer.current = event.pointerId
      event.currentTarget.classList.add('is-grabbed')
      physics.begin(pointFor(event).angle)
      hapticService.tick()

      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Continue without capture.
      }
    },

    onPointerMove: (event) => {
      if (!enabled || activePointer.current !== event.pointerId) return

      const now = performance.now()
      const point = pointFor(event)
      if (point.distance < CENTER_DEAD_ZONE) {
        physics.reanchor(point.angle, now)
        return
      }

      const result = physics.move(point.angle, now, sensitivity)
      if (result.ticks > 0) {
        hapticService.tick(now)
      }
    },

    onPointerUp: release,
    onPointerCancel: release,

    onLostPointerCapture: (event) => {
      if (activePointer.current !== event.pointerId) return
      activePointer.current = null
      physics.end()
      event.currentTarget.classList.remove('is-grabbed')
    },

    onContextMenu: (event) => {
      event.preventDefault()
    },
  }
}

import { useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { hapticService } from '../../services/haptics/HapticService'
import type { StonePhysics } from './stonePhysics'

interface UseStoneGestureOptions {
  physics: StonePhysics
  enabled: boolean
  sensitivity: number
}

interface PointerHandlers {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void
  onLostPointerCapture: (event: ReactPointerEvent<HTMLElement>) => void
  onContextMenu: (event: React.MouseEvent<HTMLElement>) => void
}

export function useStoneGesture({
  physics,
  enabled,
  sensitivity,
}: UseStoneGestureOptions): PointerHandlers {
  const activePointer = useRef<number | null>(null)
  const lastPoint = useRef({ x: 0, y: 0 })
  const lastHapticAttempt = useRef(0)

  useEffect(() => {
    if (!enabled) {
      activePointer.current = null
      physics.release()
    }
  }, [enabled, physics])

  useEffect(() => {
    return () => {
      physics.release()
      hapticService.stop()
    }
  }, [physics])

  const release = (event: ReactPointerEvent<HTMLElement>) => {
    if (activePointer.current !== event.pointerId) return
    activePointer.current = null
    physics.release()
    event.currentTarget.classList.remove('is-grabbed')

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId)
      } catch {
        // Capture may already have been lost by the browser.
      }
    }
  }

  return {
    onPointerDown: (event) => {
      if (!enabled || activePointer.current !== null) return
      if (event.pointerType === 'mouse' && event.button !== 0) return

      activePointer.current = event.pointerId
      lastPoint.current = { x: event.clientX, y: event.clientY }
      physics.grab()
      event.currentTarget.classList.add('is-grabbed')

      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Pointer capture is an enhancement; keep working without it.
      }
    },

    onPointerMove: (event) => {
      if (!enabled || activePointer.current !== event.pointerId) return

      const dx = event.clientX - lastPoint.current.x
      const dy = event.clientY - lastPoint.current.y
      if (Math.abs(dx) + Math.abs(dy) < 0.2) return

      lastPoint.current = { x: event.clientX, y: event.clientY }
      physics.drag(dx, dy, sensitivity)

      const now = performance.now()
      if (now - lastHapticAttempt.current >= 110) {
        lastHapticAttempt.current = now
        hapticService.pulse(now)
      }
    },

    onPointerUp: release,
    onPointerCancel: release,

    onLostPointerCapture: (event) => {
      if (activePointer.current !== event.pointerId) return
      activePointer.current = null
      physics.release()
      event.currentTarget.classList.remove('is-grabbed')
    },

    onContextMenu: (event) => {
      event.preventDefault()
    },
  }
}

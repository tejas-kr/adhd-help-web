import { useState } from 'react'
import { DialCanvas } from './DialCanvas'
import { DialPhysics } from './dialPhysics'
import { useDialGesture } from './useDialGesture'

interface InfiniteDialProps {
  sensitivity: number
  reduceMotion: boolean
  enabled: boolean
}

export function InfiniteDial({ sensitivity, reduceMotion, enabled }: InfiniteDialProps) {
  const [physics] = useState(() => new DialPhysics())
  const handlers = useDialGesture({ physics, enabled, sensitivity })

  return (
    <div
      className="fidget-stage"
      role="application"
      aria-label="Infinite Dial. Drag your thumb in a circle around the dial to rotate it."
      onDragStart={(event) => event.preventDefault()}
      {...handlers}
    >
      <DialCanvas physics={physics} reduceMotion={reduceMotion} />
    </div>
  )
}

import { useState } from 'react'
import { StoneCanvas } from './StoneCanvas'
import { StonePhysics } from './stonePhysics'
import { useStoneGesture } from './useStoneGesture'

interface WorryStoneProps {
  sensitivity: number
  reduceMotion: boolean
  enabled: boolean
}

export function WorryStone({ sensitivity, reduceMotion, enabled }: WorryStoneProps) {
  const [physics] = useState(() => new StonePhysics())
  const handlers = useStoneGesture({ physics, enabled, sensitivity })

  return (
    <div
      className="fidget-stage"
      role="application"
      aria-label="Worry Stone. Drag your thumb slowly across the screen to interact."
      onDragStart={(event) => event.preventDefault()}
      {...handlers}
    >
      <StoneCanvas physics={physics} reduceMotion={reduceMotion} />
    </div>
  )
}

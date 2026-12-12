import type { CSSProperties } from 'react'

interface SliderProps {
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  label: string
  valueLabel: string
}

export function Slider({
  value,
  min,
  max,
  step,
  onChange,
  label,
  valueLabel,
}: SliderProps) {
  const fill = ((value - min) / (max - min)) * 100

  return (
    <div className="range-wrap">
      <input
        className="range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        style={{ '--fill': `${fill}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="range-value">{valueLabel}</span>
    </div>
  )
}

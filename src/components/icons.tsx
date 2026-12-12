import type { SVGProps } from 'react'

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number
}

function iconProps({ size = 20, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...props,
  }
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 12h13" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M19 12H6" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  )
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="m15 6-6 6 6 6" />
    </svg>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="m5 12 4.2 4.2L19 6.5" />
    </svg>
  )
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="m6 6 12 12" />
      <path d="m18 6-12 12" />
    </svg>
  )
}

export function SettingsIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 7h9" />
      <path d="M17 7h3" />
      <circle cx="15" cy="7" r="2" />
      <path d="M4 17h3" />
      <path d="M11 17h9" />
      <circle cx="9" cy="17" r="2" />
    </svg>
  )
}

export function HistoryIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3.2 4.6v4.6h4.6" />
      <path d="M12 8v4.4l2.8 1.7" />
    </svg>
  )
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="12" r="8.3" />
      <path d="M12 7.5V12l3 1.8" />
    </svg>
  )
}

export function TimerIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="13" r="7.4" />
      <path d="M12 9.8V13l2.2 1.4" />
      <path d="M9.5 2.8h5" />
    </svg>
  )
}

export function VibrateIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="8" y="4" width="8" height="16" rx="2.2" />
      <path d="M4.5 9v6" />
      <path d="M2 10.5v3" />
      <path d="M19.5 9v6" />
      <path d="M22 10.5v3" />
    </svg>
  )
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M9 5v14" />
      <path d="M15 5v14" />
    </svg>
  )
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M8 5.5v13l10-6.5-10-6.5Z" />
    </svg>
  )
}

export function StopIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
    </svg>
  )
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5Z" />
    </svg>
  )
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3.2 19 6v5.2c0 4.3-2.8 7.6-7 9.6-4.2-2-7-5.3-7-9.6V6l7-2.8Z" />
      <path d="m9.2 12 2 2 3.7-4" />
    </svg>
  )
}

export function InfoIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 7h14" />
      <path d="M9.5 7V4.8h5V7" />
      <path d="m7.5 7 .8 12h7.4l.8-12" />
      <path d="M10.5 10.5v5" />
      <path d="M13.5 10.5v5" />
    </svg>
  )
}

export function SparkIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3.5c.5 4.3 2.7 6.5 7 7-4.3.5-6.5 2.7-7 7-.5-4.3-2.7-6.5-7-7 4.3-.5 6.5-2.7 7-7Z" />
    </svg>
  )
}

export function HandIcon(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M8.5 11.2V6.8a1.6 1.6 0 0 1 3.2 0v4" />
      <path d="M11.7 10.6V5.6a1.6 1.6 0 0 1 3.2 0v5" />
      <path d="M14.9 10.8V7.4a1.6 1.6 0 0 1 3.2 0v6.2c0 3.8-2.3 6.6-6 6.6-2.5 0-4.2-1.2-5.4-3.2l-2.1-3.5a1.5 1.5 0 0 1 2.4-1.7l2.1 2.1" />
    </svg>
  )
}

export function StoneIcon({ size = 28, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 32"
      fill="none"
      aria-hidden
      {...props}
    >
      <path
        d="M14.8 2.8c5.9.5 9.9 4.8 10.1 10.7.2 5.3 1 9.1-2.4 13-3.3 3.8-8.6 4.3-12.6 1.6C6 25.5 3 21.8 3 16.5 3 9.4 7.5 2.2 14.8 2.8Z"
        fill="url(#stone-fill)"
        stroke="currentColor"
        strokeOpacity=".28"
        strokeWidth=".9"
      />
      <ellipse cx="10.4" cy="9.4" rx="3.1" ry="2.2" fill="#fff" fillOpacity=".22" transform="rotate(-28 10.4 9.4)" />
      <defs>
        <radialGradient id="stone-fill" cx="0" cy="0" r="1" gradientTransform="translate(10.5 9.5) rotate(52) scale(23)">
          <stop stopColor="#73E6D0" stopOpacity=".9" />
          <stop offset=".45" stopColor="#00BFA5" stopOpacity=".65" />
          <stop offset="1" stopColor="#062B2A" stopOpacity=".5" />
        </radialGradient>
      </defs>
    </svg>
  )
}

export function DialIcon({ size = 28, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden {...props}>
      <circle cx="14" cy="14" r="11.2" stroke="currentColor" strokeOpacity=".3" strokeWidth=".9" />
      <circle cx="14" cy="14" r="8.3" stroke="currentColor" strokeOpacity=".45" strokeWidth=".9" />
      <circle cx="14" cy="14" r="5.2" stroke="currentColor" strokeOpacity=".7" strokeWidth="1.1" />
      <circle cx="14" cy="14" r="2" fill="currentColor" fillOpacity=".85" />
      <circle cx="14" cy="4.4" r="1.2" fill="#73E6D0" />
      <path d="M14 7.2v2.1" stroke="currentColor" strokeOpacity=".55" strokeWidth=".9" />
    </svg>
  )
}

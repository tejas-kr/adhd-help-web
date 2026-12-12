import { useEffect, useRef } from 'react'
import type { DialPhysics } from './dialPhysics'
import { TAU } from './dialMath'

interface DialCanvasProps {
  physics: DialPhysics
  reduceMotion: boolean
}

export function DialCanvas({ physics, reduceMotion }: DialCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let width = 0
    let height = 0
    let dpr = 1

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    let raf = 0
    let last = performance.now()
    let time = 0

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      time += dt
      physics.step(dt)

      if (width > 0 && height > 0) {
        const ctx = context
        const pose = physics.pose
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, width, height)

        const cx = width / 2
        const cy = height * 0.5
        const radius = Math.min(width * 0.4, height * 0.26, 145)
        const motion = reduceMotion ? 0.2 : 1
        const breathe = 1 + Math.sin(time * 0.5) * 0.003 * motion
        const press = pose.dragging ? 0.005 : 0
        const scale = (1 + pose.tickFlash * 0.007 + press) * breathe

        // Ambient bloom.
        const glow = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius * 1.7)
        glow.addColorStop(0, 'rgba(0, 191, 165, 0.15)')
        glow.addColorStop(0.5, 'rgba(0, 191, 165, 0.055)')
        glow.addColorStop(1, 'rgba(0, 191, 165, 0)')
        ctx.fillStyle = glow
        ctx.fillRect(0, 0, width, height)

        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(scale, scale)

        // Outer bezel.
        const bezel = ctx.createRadialGradient(
          -radius * 0.3,
          -radius * 0.35,
          radius * 0.1,
          0,
          0,
          radius * 1.14,
        )
        bezel.addColorStop(0, 'rgba(18, 54, 51, 0.5)')
        bezel.addColorStop(0.7, 'rgba(6, 24, 23, 0.55)')
        bezel.addColorStop(1, 'rgba(2, 12, 11, 0.25)')
        ctx.beginPath()
        ctx.arc(0, 0, radius * 1.11, 0, TAU)
        ctx.fillStyle = bezel
        ctx.fill()
        ctx.strokeStyle = 'rgba(115, 230, 208, 0.18)'
        ctx.lineWidth = 1
        ctx.stroke()

        // Static ring scaffolding.
        for (let i = 0; i < 5; i += 1) {
          const ringRadius = radius * [1, 0.82, 0.63, 0.45, 0.3][i]
          ctx.beginPath()
          ctx.arc(0, 0, ringRadius, 0, TAU)
          ctx.strokeStyle =
            i === 0 ? 'rgba(115, 230, 208, 0.3)' : `rgba(115, 230, 208, ${0.19 - i * 0.018})`
          ctx.lineWidth = i === 0 ? 1.4 : 1
          ctx.stroke()
        }

        // Fine radial detents that turn at roughly half speed.
        const detentRotation = (pose.rotation * 0.55) % TAU
        for (let i = 0; i < 60; i += 1) {
          const angle = (i / 60) * TAU + detentRotation
          const major = i % 5 === 0
          const inner = radius * (major ? 1.015 : 1.03)
          const outer = inner + (major ? 8 : 3.5)
          ctx.beginPath()
          ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
          ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
          ctx.strokeStyle = major
            ? 'rgba(115, 230, 208, 0.55)'
            : 'rgba(115, 230, 208, 0.27)'
          ctx.lineWidth = major ? 1.3 : 1
          ctx.stroke()
        }

        // Three luminous accents that follow the dial.
        ctx.save()
        ctx.rotate((pose.rotation * 0.75) % TAU)
        for (let i = 0; i < 3; i += 1) {
          const start = (i / 3) * TAU + 0.18
          const end = start + 0.5
          ctx.beginPath()
          ctx.arc(0, 0, radius, start, end)
          ctx.strokeStyle = `rgba(115, 230, 208, ${0.68 + pose.tickFlash * 0.16})`
          ctx.lineWidth = 2.2
          ctx.lineCap = 'round'
          ctx.stroke()
        }
        ctx.restore()

        // Counter-rotating inner dashes.
        ctx.save()
        ctx.rotate((-pose.rotation * 0.42) % TAU)
        ctx.beginPath()
        ctx.arc(0, 0, radius * 0.56, 0, TAU)
        ctx.setLineDash([1.5, 8])
        ctx.lineDashOffset = (pose.rotation * radius * 0.18) % 1000
        ctx.strokeStyle = 'rgba(115, 230, 208, 0.5)'
        ctx.lineWidth = 2
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()

        // Tick flash ring.
        if (pose.tickFlash > 0) {
          ctx.beginPath()
          ctx.arc(0, 0, radius * 0.96, 0, TAU)
          ctx.strokeStyle = `rgba(115, 230, 208, ${pose.tickFlash * 0.42})`
          ctx.lineWidth = 3
          ctx.shadowColor = 'rgba(0, 191, 165, 0.7)'
          ctx.shadowBlur = 18
          ctx.stroke()
          ctx.shadowBlur = 0
        }

        // Central knob.
        const knob = ctx.createRadialGradient(
          -radius * 0.06,
          -radius * 0.08,
          0,
          0,
          0,
          radius * 0.25,
        )
        knob.addColorStop(0, 'rgba(94, 174, 159, 0.78)')
        knob.addColorStop(0.55, 'rgba(10, 52, 48, 0.92)')
        knob.addColorStop(1, 'rgba(2, 16, 15, 0.95)')
        ctx.beginPath()
        ctx.arc(0, 0, radius * 0.22, 0, TAU)
        ctx.fillStyle = knob
        ctx.fill()
        ctx.strokeStyle = 'rgba(115, 230, 208, 0.24)'
        ctx.lineWidth = 1
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(0, 0, radius * 0.13, 0, TAU)
        ctx.strokeStyle = 'rgba(115, 230, 208, 0.2)'
        ctx.stroke()

        // Orbiting indicator.
        const markerAngle = pose.rotation - Math.PI / 2
        const markerRadius = radius * 0.9
        const markerX = Math.cos(markerAngle) * markerRadius
        const markerY = Math.sin(markerAngle) * markerRadius

        ctx.beginPath()
        ctx.moveTo(
          Math.cos(markerAngle) * radius * 0.76,
          Math.sin(markerAngle) * radius * 0.76,
        )
        ctx.lineTo(markerX, markerY)
        ctx.strokeStyle = 'rgba(115, 230, 208, 0.72)'
        ctx.lineWidth = 1.4
        ctx.lineCap = 'round'
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(markerX, markerY, 3.2 + pose.tickFlash * 1.1, 0, TAU)
        ctx.fillStyle = '#9cf7e7'
        ctx.shadowColor = 'rgba(0, 191, 165, 0.9)'
        ctx.shadowBlur = 16
        ctx.fill()
        ctx.shadowBlur = 0

        // A restrained highlight on the upper-left of the bezel.
        ctx.beginPath()
        ctx.arc(0, 0, radius * 1.06, Math.PI * 1.05, Math.PI * 1.45)
        ctx.strokeStyle = 'rgba(210, 255, 247, 0.18)'
        ctx.lineWidth = 1.6
        ctx.lineCap = 'round'
        ctx.stroke()

        ctx.restore()
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [physics, reduceMotion])

  return <canvas ref={canvasRef} aria-hidden />
}

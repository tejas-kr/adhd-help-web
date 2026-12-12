import { useEffect, useRef } from 'react'
import type { StonePhysics } from './stonePhysics'

interface StoneCanvasProps {
  physics: StonePhysics
  reduceMotion: boolean
}

const TAU = Math.PI * 2
const SEGMENTS = 108

export function StoneCanvas({ physics, reduceMotion }: StoneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let width = 0
    let height = 0
    let dpr = 1
    let pressScale = 1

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
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, width, height)

        const state = physics.pose
        const cx = width / 2
        const cy = height * 0.49
        const motion = reduceMotion ? 0.18 : 1

        const breathe =
          Math.sin(time * 0.68) * 0.012 * motion +
          Math.sin(time * 0.31 + 1.4) * 0.008 * motion
        const bobX = Math.sin(time * 0.42) * 3 * motion
        const bobY = Math.cos(time * 0.36) * 3.6 * motion

        const rx = Math.min(width * 0.36, 145) * (1 + breathe)
        const ry = Math.min(height * 0.235, 192) * (1 + breathe)

        pressScale += ((physics.pressed ? 1.014 : 1) - pressScale) * 0.08
        const scaledRx = rx * pressScale
        const scaledRy = ry * pressScale

        const bx = cx + state.x + bobX
        const by = cy + state.y + bobY
        const tilt = state.x * 0.0019
        const cosTilt = Math.cos(tilt)
        const sinTilt = Math.sin(tilt)

        const makePath = () => {
          ctx.beginPath()
          for (let i = 0; i <= SEGMENTS; i += 1) {
            const angle = (i / SEGMENTS) * TAU
            const wobble =
              Math.sin(angle * 3 + time * 0.55) * 0.042 * motion +
              Math.sin(angle * 5 - time * 0.37 + 2.1) * 0.026 * motion +
              Math.sin(angle * 7 + time * 0.23 + 0.8) * 0.014 * motion

            const stretch =
              state.deformation * 0.16 * Math.cos(2 * (angle - physics.angle))
            const squash = state.deformation * 0.035 * Math.cos(angle - physics.angle)
            const radius = 1 + wobble + stretch + squash

            const localX = Math.cos(angle) * scaledRx * radius
            const localY = Math.sin(angle) * scaledRy * radius
            const x = bx + localX * cosTilt - localY * sinTilt
            const y = by + localX * sinTilt + localY * cosTilt

            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.closePath()
        }

        // Floor glow.
        ctx.save()
        ctx.translate(cx, cy + scaledRy * 0.72)
        ctx.scale(1, 0.36)
        const floor = ctx.createRadialGradient(0, 0, 0, 0, 0, scaledRx * 1.75)
        floor.addColorStop(0, 'rgba(0, 191, 165, 0.1)')
        floor.addColorStop(0.55, 'rgba(0, 191, 165, 0.035)')
        floor.addColorStop(1, 'rgba(0, 191, 165, 0)')
        ctx.fillStyle = floor
        ctx.beginPath()
        ctx.arc(0, 0, scaledRx * 1.75, 0, TAU)
        ctx.fill()
        ctx.restore()

        // Halo behind the stone.
        const halo = ctx.createRadialGradient(
          bx,
          by,
          scaledRx * 0.4,
          bx,
          by,
          scaledRx * 1.7,
        )
        halo.addColorStop(0, 'rgba(0, 191, 165, 0.12)')
        halo.addColorStop(0.55, 'rgba(0, 191, 165, 0.05)')
        halo.addColorStop(1, 'rgba(0, 191, 165, 0)')
        ctx.fillStyle = halo
        ctx.fillRect(0, 0, width, height)

        // Soft luminous edge.
        makePath()
        ctx.save()
        ctx.shadowColor = 'rgba(0, 216, 184, 0.6)'
        ctx.shadowBlur = 46
        ctx.fillStyle = 'rgba(0, 191, 165, 0.13)'
        ctx.fill()
        ctx.restore()

        // Body.
        const body = ctx.createRadialGradient(
          bx - scaledRx * 0.34,
          by - scaledRy * 0.42,
          scaledRx * 0.03,
          bx + scaledRx * 0.06,
          by + scaledRy * 0.1,
          scaledRx * 1.52,
        )
        body.addColorStop(0, '#cbfff8')
        body.addColorStop(0.08, '#8af4e2')
        body.addColorStop(0.24, '#35ddc2')
        body.addColorStop(0.46, '#00b79e')
        body.addColorStop(0.68, '#087568')
        body.addColorStop(0.86, '#074842')
        body.addColorStop(1, '#052e2b')

        makePath()
        ctx.fillStyle = body
        ctx.fill()

        // Internal shading and slow-moving luminosity.
        ctx.save()
        makePath()
        ctx.clip()

        const shade = ctx.createRadialGradient(
          bx + scaledRx * 0.58,
          by + scaledRy * 0.52,
          0,
          bx + scaledRx * 0.58,
          by + scaledRy * 0.52,
          scaledRx * 1.35,
        )
        shade.addColorStop(0, 'rgba(0, 18, 16, 0.62)')
        shade.addColorStop(0.65, 'rgba(0, 22, 20, 0.18)')
        shade.addColorStop(1, 'rgba(0, 22, 20, 0)')
        ctx.fillStyle = shade
        ctx.fillRect(0, 0, width, height)

        const innerLightX =
          bx - scaledRx * 0.22 + Math.sin(time * 0.36) * scaledRx * 0.12
        const innerLightY =
          by - scaledRy * 0.2 + Math.cos(time * 0.29) * scaledRy * 0.08
        const innerLight = ctx.createRadialGradient(
          innerLightX,
          innerLightY,
          0,
          innerLightX,
          innerLightY,
          scaledRx * 0.95,
        )
        innerLight.addColorStop(0, 'rgba(180, 255, 244, 0.2)')
        innerLight.addColorStop(0.45, 'rgba(45, 231, 204, 0.08)')
        innerLight.addColorStop(1, 'rgba(45, 231, 204, 0)')
        ctx.fillStyle = innerLight
        ctx.fillRect(0, 0, width, height)

        // A slower, deeper current of teal inside the stone.
        const currentX =
          bx + scaledRx * 0.2 + Math.cos(time * 0.23 + 1.2) * scaledRx * 0.16
        const currentY =
          by + scaledRy * 0.28 + Math.sin(time * 0.31) * scaledRy * 0.12
        const current = ctx.createRadialGradient(
          currentX,
          currentY,
          0,
          currentX,
          currentY,
          scaledRx * 0.78,
        )
        current.addColorStop(0, 'rgba(115, 230, 208, 0.1)')
        current.addColorStop(1, 'rgba(115, 230, 208, 0)')
        ctx.fillStyle = current
        ctx.fillRect(0, 0, width, height)

        // Glassy highlight on the upper-left shoulder.
        const specular = ctx.createRadialGradient(
          bx - scaledRx * 0.38,
          by - scaledRy * 0.42,
          0,
          bx - scaledRx * 0.3,
          by - scaledRy * 0.34,
          scaledRx * 0.68,
        )
        specular.addColorStop(0, 'rgba(255, 255, 255, 0.34)')
        specular.addColorStop(0.35, 'rgba(214, 255, 248, 0.12)')
        specular.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = specular
        ctx.beginPath()
        ctx.ellipse(
          bx - scaledRx * 0.28,
          by - scaledRy * 0.36,
          scaledRx * 0.44,
          scaledRy * 0.26,
          -0.5,
          0,
          TAU,
        )
        ctx.fill()
        ctx.restore()

        // Rim light.
        makePath()
        ctx.strokeStyle = 'rgba(160, 255, 238, 0.26)'
        ctx.lineWidth = 1.2
        ctx.stroke()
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

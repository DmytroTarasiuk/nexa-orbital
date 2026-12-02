import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

interface Star {
  x: number
  y: number
  z: number // depth 0..1, nearer stars are brighter, bigger and move more
  r: number
  phase: number
  warm: boolean
}

/**
 * Lightweight 2D-canvas starfield with depth parallax and twinkle.
 * Pauses when offscreen or the tab is hidden; renders a single still frame for reduced motion.
 */
export function Starfield({ density = 0.00022, className }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d', { alpha: true })!
    let stars: Star[] = []
    let w = 0
    let h = 0
    let raf = 0
    let visible = true
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(900, Math.round(w * h * density))
      stars = Array.from({ length: count }, () => {
        const z = Math.random() ** 2.2
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          r: 0.35 + z * 1.15,
          phase: Math.random() * Math.PI * 2,
          warm: Math.random() < 0.12,
        }
      })
      if (reduced) draw(0)
    }

    const draw = (t: number) => {
      pointer.x += (pointer.tx - pointer.x) * 0.04
      pointer.y += (pointer.ty - pointer.y) * 0.04
      ctx.clearRect(0, 0, w, h)
      for (const s of stars) {
        const tw = reduced ? 0.8 : 0.55 + 0.45 * Math.sin(t * 0.0012 * (0.4 + s.z) + s.phase)
        const px = s.x + pointer.x * s.z * 18
        const py = s.y + pointer.y * s.z * 12 - (reduced ? 0 : (t * 0.004 * s.z) % h)
        const y = ((py % h) + h) % h
        ctx.globalAlpha = (0.25 + s.z * 0.75) * tw
        ctx.fillStyle = s.warm ? '#ffd9b8' : '#e8eeff'
        ctx.beginPath()
        ctx.arc(px, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const loop = (t: number) => {
      draw(t)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (reduced || raf || !visible || document.hidden) return
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2
    }
    const onVisibility = () => (document.hidden ? stop() : start())

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) start()
      else stop()
    })
    io.observe(canvas)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    resize()
    start()

    return () => {
      stop()
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [density, reduced])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}

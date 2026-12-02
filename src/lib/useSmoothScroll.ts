import Lenis from 'lenis'
import { useEffect } from 'react'
import { useReducedMotion } from 'motion/react'

let instance: Lenis | null = null

/** Smooth wheel scrolling for the landing page. Disabled for reduced-motion users. */
export function useSmoothScroll() {
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 0.9, anchors: { offset: -64 } })
    instance = lenis
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t)
      raf = requestAnimationFrame(loop)
    })
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      instance = null
    }
  }, [reduced])
}

/** Scroll to an element or offset, using Lenis when active. */
export function scrollTo(target: string | number, offset = typeof target === 'number' ? 0 : -64) {
  if (instance) return instance.scrollTo(target, { offset })
  if (typeof target === 'number') return window.scrollTo({ top: target + offset })
  document.querySelector(target)?.scrollIntoView()
}

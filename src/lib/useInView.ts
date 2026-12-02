import { useEffect, useState, type RefObject } from 'react'

/** True once (or while, with `once: false`) the element intersects the viewport. */
export function useInView(ref: RefObject<Element | null>, { rootMargin = '0px', once = true } = {}) {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting)
        if (entry.isIntersecting && once) io.disconnect()
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, rootMargin, once])

  return inView
}

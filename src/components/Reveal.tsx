import { m, useReducedMotion, type HTMLMotionProps } from 'motion/react'

const EASE = [0.16, 1, 0.3, 1] as const

/** Motion props for a one-shot "rise into view" entrance; spread onto any `m.*` element. */
export function useReveal(delay = 0, y = 24) {
  const reduced = useReducedMotion()
  return {
    initial: reduced ? false : { opacity: 0, y, filter: 'blur(6px)' },
    whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
    viewport: { once: true, margin: '0px 0px -12% 0px' },
    transition: { duration: 1, delay, ease: EASE },
  } as const
}

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  delay = 0,
  y = 24,
  children,
  ...rest
}: { delay?: number; y?: number } & HTMLMotionProps<'div'>) {
  return (
    <m.div {...useReveal(delay, y)} {...rest}>
      {children}
    </m.div>
  )
}

import { cn } from '../lib/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-7', className)}>
      <circle cx="16" cy="16" r="6.2" fill="currentColor" />
      <ellipse
        cx="16"
        cy="16"
        rx="13"
        ry="5"
        fill="none"
        stroke="var(--color-flare)"
        strokeWidth="1.5"
        transform="rotate(-28 16 16)"
      />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[0.95rem] font-semibold tracking-[0.32em]">NEXA</span>
    </span>
  )
}

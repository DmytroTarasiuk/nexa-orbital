import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'wouter'
import { cn } from '../lib/cn'

type Variant = 'primary' | 'ghost' | 'quiet'

const base =
  'group relative inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition-[background-color,color,box-shadow,transform,opacity] duration-300 ease-(--ease-out-expo) active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100'

const variants: Record<Variant, string> = {
  primary:
    'bg-fg text-ink shadow-[0_0_0_1px_rgb(255_255_255/.2),0_8px_30px_-8px_rgb(255_138_76/.55)] hover:bg-white hover:shadow-[0_0_0_1px_rgb(255_255_255/.3),0_10px_40px_-6px_rgb(255_138_76/.75)]',
  ghost: 'bg-white/[0.04] text-fg ring-1 ring-inset ring-line-2 backdrop-blur hover:bg-white/[0.08]',
  quiet: 'text-fg-2 hover:text-fg',
}

const sizes = { md: 'h-11 px-5 text-sm', lg: 'h-13 px-7 text-[0.95rem]', sm: 'h-9 px-4 text-[0.8125rem]' }

interface Common {
  variant?: Variant
  size?: keyof typeof sizes
  arrow?: boolean
  children: ReactNode
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-3.5 transition-transform duration-300 ease-(--ease-out-expo) group-hover:translate-x-0.5"
    >
      <path
        d="M3 8h9.5M8.5 4l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Button({
  variant = 'primary',
  size = 'md',
  arrow,
  className,
  children,
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
      {arrow && <Arrow />}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  arrow,
  className,
  children,
  to,
  ...rest
}: Common & { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>) {
  return (
    <Link href={to} className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
      {arrow && <Arrow />}
    </Link>
  )
}

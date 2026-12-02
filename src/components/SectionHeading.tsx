import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { Reveal } from './Reveal'

export function SectionHeading({
  index,
  label,
  title,
  lede,
  className,
}: {
  index: string
  label: string
  title: ReactNode
  lede?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('grid gap-6 md:grid-cols-12 md:gap-8', className)}>
      <Reveal className="md:col-span-3">
        <p className="eyebrow flex items-center gap-3">
          <span className="text-flare">{index}</span>
          <span className="h-px w-6 bg-line-2" />
          {label}
        </p>
      </Reveal>
      <div className="md:col-span-9">
        <Reveal delay={0.05}>
          <h2 className="text-headline font-medium text-balance">{title}</h2>
        </Reveal>
        {lede && (
          <Reveal delay={0.12}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-fg-2">{lede}</p>
          </Reveal>
        )}
      </div>
    </div>
  )
}

import { m, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { cabinById, tierById, type ReservationResult } from '../../../shared/booking'
import { ButtonLink } from '../../components/Button'
import { formatDay, formatUsd } from '../../lib/format'

const NEXT = [
  { t: 'Within 2 working days', d: 'A mission advisor calls you to go through the details and answer questions.' },
  { t: 'Within 3 weeks', d: 'Medical screening with our flight surgeons, done remotely or at a partner clinic.' },
  { t: 'After clearance', d: 'Refundable deposit, your preparation plan, and an introduction to your crew.' },
]

export function Success({ result, firstName }: { result: ReservationResult; firstName?: string }) {
  const reduced = useReducedMotion()
  const [copied, setCopied] = useState(false)
  const tier = tierById(result.tier)
  const cabin = cabinById(result.cabin)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.reference)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked: the reference is visible and selectable anyway */
    }
  }

  return (
    <m.div
      initial={reduced ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-2xl text-center"
    >
      <div className="relative mx-auto grid size-24 place-items-center">
        <m.svg viewBox="0 0 96 96" className="absolute inset-0" aria-hidden="true">
          <circle cx="48" cy="48" r="46" fill="none" stroke="rgb(255 255 255 / .08)" strokeWidth="1.5" />
          <m.circle
            cx="48"
            cy="48"
            r="46"
            fill="none"
            stroke="var(--color-flare)"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }}
            style={{ rotate: -90, transformOrigin: 'center' }}
          />
        </m.svg>
        <m.svg viewBox="0 0 24 24" className="size-9 text-flare-2" aria-hidden="true">
          <m.path
            d="M5 12.5l4.5 4.5L19 7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.9, duration: 0.6, ease: 'easeOut' }}
          />
        </m.svg>
      </div>

      <h1
        tabIndex={-1}
        id="success-title"
        className="mt-8 text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] leading-[1.02] font-medium tracking-[-0.035em] outline-none"
      >
        You're on the manifest{firstName ? `, ${firstName}` : ''}.
      </h1>
      <p className="mx-auto mt-4 max-w-md text-fg-2">
        Your seat is held for {tier.name} on {formatDay(result.departsAt)}. We've saved your reservation and a mission
        advisor will be in touch soon.
      </p>

      <div className="mx-auto mt-10 max-w-md rounded-3xl border border-line bg-ink-1 p-6 text-left">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="eyebrow">Reference</p>
            <p className="mt-1.5 font-mono text-2xl tracking-[0.08em] select-all">{result.reference}</p>
          </div>
          <button
            type="button"
            onClick={copy}
            className="rounded-full border border-line-2 px-4 py-2 text-sm text-fg-2 transition-colors hover:text-fg"
            aria-live="polite"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
          <div>
            <dt className="text-mute">Cabin</dt>
            <dd className="mt-1">{cabin.name}</dd>
          </div>
          <div>
            <dt className="text-mute">Guests</dt>
            <dd className="mt-1">{result.guests}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-mute">Indicative total</dt>
            <dd className="mt-1 tabular-nums">{formatUsd(result.total)}</dd>
          </div>
        </dl>
      </div>

      <ol className="mx-auto mt-12 max-w-md space-y-0 text-left">
        {NEXT.map((n, i) => (
          <li key={n.t} className="relative grid grid-cols-[2rem_1fr] gap-3 pb-7 last:pb-0">
            {i < NEXT.length - 1 && (
              <span aria-hidden="true" className="absolute top-7 bottom-1 left-[0.6875rem] w-px bg-line-2" />
            )}
            <span className="mt-1 grid size-6 place-items-center rounded-full border border-line-2 font-mono text-[0.625rem] text-fg-2">
              {i + 1}
            </span>
            <div>
              <p className="font-medium">{n.t}</p>
              <p className="mt-1 text-sm leading-relaxed text-mute">{n.d}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex justify-center">
        <ButtonLink to="/" variant="ghost" size="lg">
          Back to NEXA
        </ButtonLink>
      </div>
    </m.div>
  )
}

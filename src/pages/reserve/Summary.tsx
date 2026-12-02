import { AnimatePresence, m } from 'motion/react'
import { cabinById, quote, tierById, type CabinId, type Mission, type TierId } from '../../../shared/booking'
import { WindowView } from '../../components/WindowView'
import { formatDay, formatUsd } from '../../lib/format'

interface Props {
  tier: TierId
  mission?: Mission
  cabin?: CabinId
  guests: number
}

/** Running summary of the reservation, shown beside the form on large screens. */
export function Summary({ tier: tierId, mission, cabin: cabinId, guests }: Props) {
  const tier = tierById(tierId)
  const cabin = cabinId ? cabinById(cabinId) : undefined
  const price = cabin ? quote(tierId, cabin.id, guests) : undefined

  return (
    <aside aria-label="Reservation summary" className="overflow-hidden rounded-3xl border border-line bg-ink-1">
      <div className="relative h-40 overflow-hidden">
        <WindowView scene="sunrise" seed={9} className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-1 to-transparent" />
        <p className="eyebrow absolute bottom-4 left-5 !text-fg-2">Your mission</p>
      </div>
      <dl className="divide-y divide-line px-5 pb-2 text-sm">
        <div className="flex justify-between gap-4 py-3.5">
          <dt className="text-mute">Mission</dt>
          <dd>
            {tier.name} · {tier.days} days
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3.5">
          <dt className="text-mute">Launch</dt>
          <dd className="tabular-nums">
            {mission ? formatDay(mission.departsAt) : <span className="text-mute">Not chosen</span>}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3.5">
          <dt className="text-mute">Cabin</dt>
          <dd>{cabin?.name ?? <span className="text-mute">Not chosen</span>}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3.5">
          <dt className="text-mute">Guests</dt>
          <dd className="tabular-nums">{guests}</dd>
        </div>
      </dl>
      <div className="border-t border-line bg-white/[0.02] px-5 py-5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-fg-2">Indicative total</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span
              key={price?.total ?? 'none'}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="text-xl font-medium tabular-nums"
            >
              {price ? formatUsd(price.total) : formatUsd(tier.price * guests)}
            </m.span>
          </AnimatePresence>
        </div>
        <p className="mt-1.5 text-xs text-mute">No payment today. Reserving is free.</p>
      </div>
    </aside>
  )
}

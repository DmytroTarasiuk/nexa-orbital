import { m } from 'motion/react'
import { useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { TIERS, type TierId } from '../../../../shared/booking'
import { Button } from '../../../components/Button'
import { cn } from '../../../lib/cn'
import { dayOfMonth, formatDay, formatUsdCompact, formatWeekday } from '../../../lib/format'
import { FieldError } from '../fields'
import type { FormValues } from '../types'
import type { useMissions } from '../useMissions'

const PAGE = 9

interface Props {
  tier: TierId
  onTierChange: (tier: TierId) => void
  missions: ReturnType<typeof useMissions>
}

function SeatDots({ left, capacity }: { left: number; capacity: number }) {
  return (
    <span className="flex gap-1" aria-hidden="true">
      {Array.from({ length: capacity }, (_, i) => (
        <span key={i} className={cn('size-1.5 rounded-full', i < left ? 'bg-aurora' : 'bg-white/15')} />
      ))}
    </span>
  )
}

export function MissionStep({ tier, onTierChange, missions }: Props) {
  const { register, formState, setValue } = useFormContext<FormValues>()
  const selected = useWatch<FormValues, 'missionId'>({ name: 'missionId' })

  const [limit, setLimit] = useState(PAGE)
  const departures = useMemo(() => (missions.missions ?? []).filter((x) => x.tier === tier), [missions.missions, tier])
  // Always keep the selected departure visible, even if it sits past the current page.
  const selectedIndex = departures.findIndex((x) => x.id === selected)
  const visible = departures.slice(0, Math.max(limit, selectedIndex + 1))

  const field = register('missionId')

  return (
    <div>
      {/* Tier switch */}
      <fieldset>
        <legend className="eyebrow mb-3">Mission</legend>
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-white/[0.02] p-1.5">
          {TIERS.map((t) => {
            const active = t.id === tier
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (active) return
                  onTierChange(t.id)
                  setValue('missionId', '', { shouldDirty: true })
                  setLimit(PAGE)
                }}
                className={cn(
                  'relative rounded-xl px-3 py-3 text-left transition-colors md:px-4',
                  active ? 'text-ink' : 'text-fg-2 hover:bg-white/[0.04] hover:text-fg',
                )}
              >
                {active && (
                  <m.span
                    layoutId="tier-pill"
                    className="absolute inset-0 rounded-xl bg-fg"
                    transition={{ type: 'spring', bounce: 0.12, duration: 0.5 }}
                  />
                )}
                <span className="relative block text-sm font-medium md:text-base">{t.name}</span>
                <span
                  className={cn(
                    'relative mt-0.5 block font-mono text-[0.625rem] tracking-[0.1em] uppercase',
                    active ? 'text-ink/60' : 'text-mute',
                  )}
                >
                  {t.days} days<span className="hidden sm:inline"> · {formatUsdCompact(t.price)}</span>
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      {/* Departures */}
      <fieldset className="mt-10" aria-describedby={formState.errors.missionId ? 'missionId-err' : undefined}>
        <legend className="eyebrow mb-4">Departure date</legend>

        {missions.status === 'error' && !missions.missions && (
          <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/[0.06] p-6">
            <p className="font-medium">We couldn't load departures.</p>
            <p className="mt-1 text-sm text-fg-2">{missions.error.message}</p>
            <Button type="button" variant="ghost" size="sm" className="mt-4" onClick={missions.reload}>
              Try again
            </Button>
          </div>
        )}

        {missions.status === 'loading' && !missions.missions && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-busy="true" aria-label="Loading departures">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="h-[7.5rem] animate-pulse rounded-2xl bg-white/[0.04]"
                style={{ animationDelay: `${i * 80}ms` }}
              />
            ))}
          </div>
        )}

        {missions.missions && departures.length === 0 && (
          <p className="rounded-2xl border border-line p-6 text-fg-2">
            No upcoming departures for this mission. Try another tier.
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {visible.map((mission) => {
            const soldOut = mission.seatsLeft === 0
            const checked = selected === mission.id
            return (
              <label
                key={mission.id}
                className={cn(
                  'group relative flex min-h-[7.5rem] flex-col justify-between rounded-2xl border p-4 transition-[border-color,background-color,box-shadow] duration-200',
                  soldOut
                    ? 'cursor-not-allowed border-line opacity-45'
                    : checked
                      ? 'border-flare/70 bg-flare/[0.07] shadow-[0_0_0_4px_rgb(255_138_76/.1)]'
                      : 'border-line hover:border-line-2 hover:bg-white/[0.03]',
                  'has-[:focus-visible]:shadow-[0_0_0_2px_var(--color-flare)]',
                )}
              >
                <input type="radio" value={mission.id} disabled={soldOut} className="sr-only" {...field} />
                <span className="flex items-start justify-between">
                  <span>
                    <span className="block text-3xl font-medium tracking-tight tabular-nums">
                      {dayOfMonth(mission.departsAt)}
                    </span>
                    <span className="font-mono text-[0.625rem] tracking-[0.12em] text-mute uppercase">
                      {formatWeekday(mission.departsAt)} · {formatDay(mission.departsAt).replace(/^\d+ /, '')}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'grid size-5 place-items-center rounded-full border transition-colors',
                      checked ? 'border-flare bg-flare' : 'border-line-2',
                    )}
                  >
                    {checked && <span className="size-1.5 rounded-full bg-ink" />}
                  </span>
                </span>
                <span className="mt-3 flex items-center justify-between gap-2 text-xs">
                  <span className="text-mute">Back {formatDay(mission.returnsAt).replace(/ \d{4}$/, '')}</span>
                  {soldOut ? (
                    <span className="font-mono tracking-[0.1em] text-mute uppercase">Sold out</span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <SeatDots left={mission.seatsLeft} capacity={mission.capacity} />
                      <span className="sr-only">
                        {mission.seatsLeft} of {mission.capacity} seats left
                      </span>
                    </span>
                  )}
                </span>
              </label>
            )
          })}
        </div>
        {visible.length < departures.length && (
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE)}
            className="mt-4 w-full rounded-2xl border border-dashed border-line-2 py-3.5 text-sm text-fg-2 transition-colors hover:border-fg-2/40 hover:text-fg"
          >
            Show later departures ({departures.length - visible.length} more)
          </button>
        )}
        <FieldError id="missionId-err" message={formState.errors.missionId?.message} />
      </fieldset>
    </div>
  )
}

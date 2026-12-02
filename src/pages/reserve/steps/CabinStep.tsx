import { useEffect } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { CABINS, cabinById, tierById, type CabinId, type TierId } from '../../../../shared/booking'
import { WindowView, type Frame, type Scene } from '../../../components/WindowView'
import { cn } from '../../../lib/cn'
import { formatUsdCompact } from '../../../lib/format'
import { FieldError } from '../fields'
import type { FormValues } from '../types'

const ART: Record<CabinId, { scene: Scene; frame: Frame }> = {
  berth: { scene: 'night', frame: 'port' },
  cupola: { scene: 'sunrise', frame: 'dome' },
  observatory: { scene: 'day', frame: 'panorama' },
}

export function CabinStep({ tier, seatsLeft }: { tier: TierId; seatsLeft: number | undefined }) {
  const { register, setValue, formState } = useFormContext<FormValues>()
  const cabin = useWatch<FormValues, 'cabin'>({ name: 'cabin' })
  const guests = useWatch<FormValues, 'guests'>({ name: 'guests' }) ?? 1
  const allowed = tierById(tier).cabins

  const maxGuests = Math.max(1, Math.min(cabin ? cabinById(cabin).sleeps : 3, seatsLeft ?? 3))

  // Keep the selection valid when the tier or cabin changes underneath it.
  useEffect(() => {
    if (cabin && !allowed.includes(cabin)) setValue('cabin', undefined as never, { shouldDirty: true })
  }, [allowed, cabin, setValue])
  useEffect(() => {
    if (guests > maxGuests) setValue('guests', maxGuests, { shouldDirty: true })
  }, [guests, maxGuests, setValue])

  const field = register('cabin')

  return (
    <div>
      <fieldset aria-describedby={formState.errors.cabin ? 'cabin-err' : undefined}>
        <legend className="eyebrow mb-4">Cabin</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {CABINS.map((c, i) => {
            const available = allowed.includes(c.id)
            const checked = cabin === c.id
            return (
              <label
                key={c.id}
                className={cn(
                  'group relative flex flex-col overflow-hidden rounded-2xl border transition-[border-color,box-shadow] duration-200',
                  !available
                    ? 'cursor-not-allowed border-line opacity-40'
                    : checked
                      ? 'border-flare/70 shadow-[0_0_0_4px_rgb(255_138_76/.1)]'
                      : 'border-line hover:border-line-2',
                  'has-[:focus-visible]:shadow-[0_0_0_2px_var(--color-flare)]',
                )}
              >
                <input type="radio" value={c.id} disabled={!available} className="sr-only" {...field} />
                <div className="relative aspect-[5/4] overflow-hidden bg-[#0b0d14]">
                  <WindowView
                    {...ART[c.id]}
                    seed={i + 2}
                    className="size-full transition-transform duration-700 group-hover:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-3 right-3 grid size-5 place-items-center rounded-full border backdrop-blur transition-colors',
                      checked ? 'border-flare bg-flare' : 'border-white/30 bg-ink/40',
                    )}
                  >
                    {checked && <span className="size-1.5 rounded-full bg-ink" />}
                  </span>
                </div>
                <span className="flex flex-1 flex-col p-4">
                  <span className="font-medium">{c.name}</span>
                  <span className="mt-1 text-xs text-mute">
                    {c.area} m² · sleeps {c.sleeps} · {c.window}
                  </span>
                  <span className="mt-3 text-sm">
                    {!available ? (
                      <span className="text-mute">Not offered on {tierById(tier).name}</span>
                    ) : c.supplement ? (
                      <>
                        +{formatUsdCompact(c.supplement)} <span className="text-mute">/ guest</span>
                      </>
                    ) : (
                      <span className="text-aurora">Included</span>
                    )}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
        <FieldError id="cabin-err" message={formState.errors.cabin?.message} />
      </fieldset>

      <fieldset className="mt-10">
        <legend className="eyebrow mb-4">Guests</legend>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line p-4 md:p-5">
          <div>
            <p className="font-medium">Travelling party</p>
            <p className="mt-0.5 text-sm text-mute">
              {cabin ? `${cabinById(cabin).name} sleeps up to ${cabinById(cabin).sleeps}.` : 'Choose a cabin first.'}
              {seatsLeft !== undefined &&
                seatsLeft < 3 &&
                ` ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left on this date.`}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-line p-1">
            <button
              type="button"
              aria-label="Fewer guests"
              disabled={guests <= 1}
              onClick={() => setValue('guests', guests - 1, { shouldDirty: true })}
              className="grid size-10 place-items-center rounded-full text-lg transition-colors hover:bg-white/[0.06] disabled:opacity-30"
            >
              −
            </button>
            <output aria-live="polite" className="w-10 text-center text-lg font-medium tabular-nums">
              {guests}
            </output>
            <button
              type="button"
              aria-label="More guests"
              disabled={guests >= maxGuests}
              onClick={() => setValue('guests', guests + 1, { shouldDirty: true })}
              className="grid size-10 place-items-center rounded-full text-lg transition-colors hover:bg-white/[0.06] disabled:opacity-30"
            >
              +
            </button>
          </div>
        </div>
        <FieldError id="guests-err" message={formState.errors.guests?.message} />
      </fieldset>
    </div>
  )
}

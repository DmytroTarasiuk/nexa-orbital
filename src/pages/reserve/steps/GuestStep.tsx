import { useFormContext } from 'react-hook-form'
import { MAX_AGE, MIN_AGE } from '../../../../shared/booking'
import { FieldError, TextArea, TextField } from '../fields'
import type { FormValues } from '../types'

const today = new Date()
const iso = (d: Date) => d.toISOString().slice(0, 10)
const maxBirth = iso(new Date(Date.UTC(today.getUTCFullYear() - MIN_AGE, today.getUTCMonth(), today.getUTCDate())))
const minBirth = iso(
  new Date(Date.UTC(today.getUTCFullYear() - MAX_AGE - 1, today.getUTCMonth(), today.getUTCDate() + 1)),
)

export function GuestStep({ guests }: { guests: number }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<FormValues>()

  return (
    <div>
      <p className="eyebrow mb-4">Lead guest</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="First name"
          autoComplete="given-name"
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <TextField
          label="Last name"
          autoComplete="family-name"
          error={errors.lastName?.message}
          {...register('lastName')}
        />
        <TextField
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+44 20 7946 0000"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <TextField
          label="Country of residence"
          autoComplete="country-name"
          error={errors.country?.message}
          {...register('country')}
        />
        <TextField
          label="Date of birth"
          type="date"
          autoComplete="bday"
          min={minBirth}
          max={maxBirth}
          hint={`Guests must be ${MIN_AGE}–${MAX_AGE} on the day they reserve.`}
          error={errors.birthDate?.message}
          {...register('birthDate')}
        />
        <TextArea
          className="sm:col-span-2"
          label="Anything we should know? (optional)"
          placeholder={
            guests > 1
              ? 'Names of the other guests, dietary needs, a special occasion…'
              : 'Dietary needs, a special occasion, questions…'
          }
          maxLength={500}
          error={errors.notes?.message}
          {...register('notes')}
        />
      </div>

      <div className="mt-8">
        <label className="flex items-start gap-3 rounded-2xl border border-line p-4 transition-colors has-[:checked]:border-flare/50 has-[:checked]:bg-flare/[0.05] has-[:focus-visible]:shadow-[0_0_0_2px_var(--color-flare)]">
          <input
            type="checkbox"
            className="peer sr-only"
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent ? 'consent-err' : undefined}
            {...register('consent')}
          />
          <span
            aria-hidden="true"
            className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border border-line-2 text-ink transition-colors peer-checked:border-flare peer-checked:bg-flare [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
          >
            <svg viewBox="0 0 16 16" className="size-3.5">
              <path
                d="M3.5 8.5l3 3 6-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="text-sm leading-relaxed text-fg-2">
            I agree that a NEXA mission advisor may contact me about this reservation. Reserving is free and does not
            commit me to fly.
          </span>
        </label>
        <FieldError id="consent-err" message={errors.consent?.message} />
      </div>
    </div>
  )
}

/**
 * Reservation contract shared by the web client and the API, so validation rules
 * can never drift between the form and the server.
 */
import { z } from 'zod'
import { CABIN_IDS, cabinById } from './catalog.js'

export * from './catalog.js'

export const MIN_AGE = 18
export const MAX_AGE = 85

function ageOn(birth: Date, on: Date) {
  let age = on.getUTCFullYear() - birth.getUTCFullYear()
  const m = on.getUTCMonth() - birth.getUTCMonth()
  if (m < 0 || (m === 0 && on.getUTCDate() < birth.getUTCDate())) age--
  return age
}

const trimmed = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`)

/** Guest details collected in step 3. */
export const guestSchema = z.object({
  firstName: trimmed('First name', 60),
  lastName: trimmed('Last name', 60),
  email: z.string().trim().toLowerCase().min(1, 'Email is required').pipe(z.email('Enter a valid email address')),
  phone: z
    .string({ error: 'Phone number is required' })
    .trim()
    .min(1, 'Phone number is required')
    .regex(/^\+?[0-9 ()-]{7,20}$/, 'Use digits, spaces and an optional leading +'),
  country: trimmed('Country of residence', 56),
  birthDate: z
    .string({ error: 'Enter your date of birth' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter your date of birth')
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date')
    .refine((v) => ageOn(new Date(v), new Date()) >= MIN_AGE, `Guests must be at least ${MIN_AGE}`)
    .refine((v) => ageOn(new Date(v), new Date()) <= MAX_AGE, `Guests must be ${MAX_AGE} or younger`),
  notes: z
    .string({ error: 'Notes must be text' })
    .trim()
    .max(500, 'Keep notes under 500 characters')
    .optional()
    .default(''),
  consent: z.literal(true, { error: 'Please accept to continue' }),
})

/** Full reservation payload accepted by POST /api/reservations. */
export const reservationSchema = guestSchema
  .extend({
    missionId: z.string({ error: 'Choose a mission date' }).trim().min(1, 'Choose a mission date').max(40),
    cabin: z.enum(CABIN_IDS, { error: 'Choose a cabin' }),
    guests: z
      .number({ error: 'Choose how many guests' })
      .int()
      .min(1, 'At least one guest')
      .max(3, 'At most three guests'),
  })
  .superRefine((v, ctx) => {
    const cabin = cabinById(v.cabin)
    if (cabin && v.guests > cabin.sleeps) {
      ctx.addIssue({
        code: 'custom',
        path: ['guests'],
        message: `${cabin.name} sleeps up to ${cabin.sleeps}`,
      })
    }
  })

export type ReservationInput = z.input<typeof reservationSchema>
export type ReservationPayload = z.output<typeof reservationSchema>

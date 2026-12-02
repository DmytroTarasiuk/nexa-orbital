/**
 * Booking domain shared by the web client and the API.
 * Single source of truth for tiers, cabins, pricing and the reservation contract,
 * so validation rules can never drift between the form and the server.
 */
import { z } from 'zod'

export const TIER_IDS = ['horizon', 'zenith', 'apogee'] as const
export type TierId = (typeof TIER_IDS)[number]

export const CABIN_IDS = ['berth', 'cupola', 'observatory'] as const
export type CabinId = (typeof CABIN_IDS)[number]

export interface Tier {
  id: TierId
  name: string
  days: number
  orbits: number
  /** Price per guest in USD. */
  price: number
  tagline: string
  includes: string[]
  /** Cabins that can be booked on this tier. */
  cabins: readonly CabinId[]
  featured?: boolean
}

export interface Cabin {
  id: CabinId
  name: string
  area: number
  sleeps: number
  window: string
  /** Supplement per guest in USD, added on top of the tier price. */
  supplement: number
  summary: string
}

export const TIERS: readonly Tier[] = [
  {
    id: 'horizon',
    name: 'Horizon',
    days: 4,
    orbits: 62,
    price: 1_250_000,
    tagline: 'A first look from above. Short stay, the full view.',
    includes: [
      '6 weeks of guided preparation',
      '4 days aboard NEXA',
      'Window Berth or Cupola Suite',
      'Cupola access each day',
    ],
    cabins: ['berth', 'cupola'],
  },
  {
    id: 'zenith',
    name: 'Zenith',
    days: 10,
    orbits: 156,
    price: 2_900_000,
    tagline: 'Long enough for orbit to feel like a place you live.',
    includes: [
      '10 weeks of preparation with your crew',
      '10 days aboard NEXA',
      'Pick any cabin',
      'Earth photography masterclass',
      'Two private Cupola sessions a day',
    ],
    cabins: ['berth', 'cupola', 'observatory'],
    featured: true,
  },
  {
    id: 'apogee',
    name: 'Apogee',
    days: 21,
    orbits: 328,
    price: 6_400_000,
    tagline: 'Three weeks in orbit. The station runs on your schedule.',
    includes: [
      'Bespoke 16-week preparation',
      '21 days aboard NEXA',
      'Cupola Suite or Observatory Residence',
      'EVA observation from the airlock',
      'A dedicated crew host',
    ],
    cabins: ['cupola', 'observatory'],
  },
]

export const CABINS: readonly Cabin[] = [
  {
    id: 'berth',
    name: 'Window Berth',
    area: 6,
    sleeps: 1,
    window: '48 cm port',
    supplement: 0,
    summary: 'Compact and calm, with a port beside your pillow. Most guests say it sleeps best.',
  },
  {
    id: 'cupola',
    name: 'Cupola Suite',
    area: 11,
    sleeps: 2,
    window: '1.2 m dome',
    supplement: 240_000,
    summary: 'A private dome facing Earth, a work nook, and room for two.',
  },
  {
    id: 'observatory',
    name: 'Observatory Residence',
    area: 19,
    sleeps: 3,
    window: '2.4 m panoramic wall',
    supplement: 680_000,
    summary: 'A full-height panoramic wall, a separate sleep pod and a private galley.',
  },
]

export const tierById = (id: TierId) => TIERS.find((t) => t.id === id)!
export const cabinById = (id: CabinId) => CABINS.find((c) => c.id === id)!

export function quote(tierId: TierId, cabinId: CabinId, guests: number) {
  const perGuest = tierById(tierId).price + cabinById(cabinId).supplement
  return { perGuest, total: perGuest * guests }
}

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
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .pipe(z.email('Enter a valid email address')),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .regex(/^\+?[0-9 ()-]{7,20}$/, 'Use digits, spaces and an optional leading +'),
  country: trimmed('Country of residence', 56),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter your date of birth')
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date')
    .refine((v) => ageOn(new Date(v), new Date()) >= MIN_AGE, `Guests must be at least ${MIN_AGE}`)
    .refine((v) => ageOn(new Date(v), new Date()) <= MAX_AGE, `Guests must be ${MAX_AGE} or younger`),
  notes: z.string().trim().max(500, 'Keep notes under 500 characters').optional().default(''),
  consent: z.literal(true, { error: 'Please accept to continue' }),
})

/** Full reservation payload accepted by POST /api/reservations. */
export const reservationSchema = guestSchema
  .extend({
    missionId: z.string().trim().min(1, 'Choose a mission date').max(40),
    cabin: z.enum(CABIN_IDS, { error: 'Choose a cabin' }),
    guests: z.number().int().min(1, 'At least one guest').max(3, 'At most three guests'),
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

export interface Mission {
  id: string
  tier: TierId
  departsAt: string
  returnsAt: string
  capacity: number
  seatsLeft: number
}

export interface ReservationResult {
  reference: string
  missionId: string
  tier: TierId
  departsAt: string
  cabin: CabinId
  guests: number
  total: number
  createdAt: string
}

export interface ApiError {
  error: { code: string; message: string; fields?: Record<string, string> }
}

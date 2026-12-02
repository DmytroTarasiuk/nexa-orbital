/**
 * Mission catalogue shared by the web client and the API: tiers, cabins and pricing.
 * Kept free of runtime dependencies so the landing page can import it cheaply.
 */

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

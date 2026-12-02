import express, { type ErrorRequestHandler, type Response } from 'express'
import { randomInt } from 'node:crypto'
import {
  quote,
  reservationSchema,
  tierById,
  type Mission,
  type ReservationResult,
  type TierId,
} from '../shared/booking.js'
import { getPool, withTransaction } from './db.js'
import { rateLimit } from './rate-limit.js'

/** Error with an HTTP status and a stable machine-readable code for the client. */
class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message)
  }
}

const sendError = (res: Response, err: HttpError) =>
  res.status(err.status).json({ error: { code: err.code, message: err.message, fields: err.fields } })

// Unambiguous alphabet: no 0/O or 1/I/L, so references survive being read over the phone.
const REF_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const newReference = () =>
  'NX-' + Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join('')

interface MissionRow {
  id: string
  tier: TierId
  departs_at: Date
  returns_at: Date
  capacity: number
  seats_left: number
}

const toMission = (r: MissionRow): Mission => ({
  id: r.id,
  tier: r.tier,
  departsAt: r.departs_at.toISOString(),
  returnsAt: r.returns_at.toISOString(),
  capacity: r.capacity,
  seatsLeft: r.seats_left,
})

const router = express.Router()

router.get('/health', async (_req, res) => {
  await getPool().query('SELECT 1')
  res.json({ ok: true })
})

router.get('/missions', async (_req, res) => {
  const { rows } = await getPool().query<MissionRow>(
    `SELECT m.id, m.tier, m.departs_at, m.returns_at, m.capacity,
            GREATEST(m.capacity - m.held - COALESCE(SUM(r.guests), 0), 0)::int AS seats_left
       FROM missions m
       LEFT JOIN reservations r ON r.mission_id = m.id
      WHERE m.departs_at > now()
      GROUP BY m.id
      ORDER BY m.departs_at`,
  )
  // Seat counts change, so cache only briefly at the edge.
  res.set('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=30')
  res.json({ missions: rows.map(toMission) })
})

router.post('/reservations', rateLimit({ limit: 10, windowMs: 10 * 60_000 }), async (req, res) => {
  const idempotencyKey = req.get('Idempotency-Key')?.slice(0, 64) || null

  const parsed = reservationSchema.safeParse(req.body)
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) fields[issue.path.join('.')] ??= issue.message
    return sendError(res, new HttpError(422, 'invalid_input', 'Some details need another look.', fields))
  }
  const input = parsed.data

  const result = await withTransaction<{ status: number; body: ReservationResult }>(async (db) => {
    if (idempotencyKey) {
      // A retried submit (double click, flaky network) returns the original booking.
      const existing = await db.query(
        `SELECT r.reference, r.mission_id, m.tier, m.departs_at, r.cabin, r.guests, r.total_usd, r.created_at
           FROM reservations r JOIN missions m ON m.id = r.mission_id
          WHERE r.idempotency_key = $1`,
        [idempotencyKey],
      )
      if (existing.rows[0]) return { status: 200, body: toResult(existing.rows[0]) }
    }

    // Lock the mission row so concurrent bookings for the same departure serialize.
    const { rows } = await db.query<{ tier: TierId; departs_at: Date; capacity: number; held: number }>(
      `SELECT tier, departs_at, capacity, held FROM missions
        WHERE id = $1 AND departs_at > now() FOR UPDATE`,
      [input.missionId],
    )
    const mission = rows[0]
    if (!mission) throw new HttpError(404, 'mission_not_found', 'That departure is no longer available.')

    const tier = tierById(mission.tier)
    if (!tier.cabins.includes(input.cabin)) {
      throw new HttpError(422, 'invalid_input', 'That cabin is not offered on this mission.', {
        cabin: `Not available on ${tier.name}`,
      })
    }

    const taken = await db.query<{ n: number }>(
      'SELECT COALESCE(SUM(guests), 0)::int AS n FROM reservations WHERE mission_id = $1',
      [input.missionId],
    )
    const seatsLeft = mission.capacity - mission.held - taken.rows[0].n
    if (seatsLeft < input.guests) {
      throw new HttpError(
        409,
        'not_enough_seats',
        seatsLeft > 0
          ? `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left on this departure.`
          : 'This departure just sold out.',
      )
    }

    const { total } = quote(mission.tier, input.cabin, input.guests)
    const inserted = await db.query(
      `INSERT INTO reservations
         (reference, mission_id, cabin, guests, first_name, last_name, email, phone, country,
          birth_date, notes, total_usd, idempotency_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING reference, mission_id, cabin, guests, total_usd, created_at`,
      [
        newReference(),
        input.missionId,
        input.cabin,
        input.guests,
        input.firstName,
        input.lastName,
        input.email,
        input.phone,
        input.country,
        input.birthDate,
        input.notes,
        total,
        idempotencyKey,
      ],
    )
    return {
      status: 201,
      body: toResult({ ...inserted.rows[0], tier: mission.tier, departs_at: mission.departs_at }),
    }
  })

  res.status(result.status).json(result.body)
})

function toResult(r: {
  reference: string
  mission_id: string
  tier: TierId
  departs_at: Date
  cabin: ReservationResult['cabin']
  guests: number
  total_usd: string | number
  created_at: Date
}): ReservationResult {
  return {
    reference: r.reference,
    missionId: r.mission_id,
    tier: r.tier,
    departsAt: r.departs_at.toISOString(),
    cabin: r.cabin,
    guests: r.guests,
    total: Number(r.total_usd),
    createdAt: r.created_at.toISOString(),
  }
}

export const app = express()
app.disable('x-powered-by')
app.set('trust proxy', true)
app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
  })
  next()
})
app.use(express.json({ limit: '16kb' }))
app.use('/api', router)
app.use('/api', (_req, res) => sendError(res, new HttpError(404, 'not_found', 'No such endpoint.')))

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) return sendError(res, err)
  // Malformed JSON body from express.json().
  if (err?.type === 'entity.parse.failed') {
    return sendError(res, new HttpError(400, 'bad_json', 'Request body must be valid JSON.'))
  }
  if (err?.type === 'entity.too.large') {
    return sendError(res, new HttpError(413, 'too_large', 'Request body is too large.'))
  }
  // Unique violation on the reference: astronomically rare, safe to ask for a retry.
  const status = err?.code === '23505' ? 409 : 500
  console.error('[api]', err)
  sendError(
    res,
    new HttpError(
      status,
      status === 409 ? 'conflict' : 'internal',
      'Something went wrong on our side. Please try again.',
    ),
  )
}
app.use(errorHandler)

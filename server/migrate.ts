/**
 * Applies schema.sql and seeds the departure schedule.
 * Usage: DATABASE_URL=... npm run db:migrate
 * Runs automatically in the Vercel build (`vercel-build`), so every deploy has an up-to-date schema.
 */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { TIERS, type TierId } from '../shared/booking.js'
import { getPool } from './db.js'

const CAPACITY: Record<TierId, number> = { horizon: 6, zenith: 6, apogee: 4 }
/** Day-of-month departures per tier; Apogee flies every other month. */
const SCHEDULE: Record<TierId, { days: number[]; everyMonths: number }> = {
  horizon: { days: [6, 20], everyMonths: 1 },
  zenith: { days: [13], everyMonths: 1 },
  apogee: { days: [2], everyMonths: 2 },
}

/** Small deterministic PRNG so the seed is stable across runs. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildSchedule() {
  const rand = mulberry32(408)
  const rows: { id: string; tier: TierId; departs: Date; returns: Date; capacity: number; held: number }[] = []
  // 24 months of departures starting March 2027.
  for (let m = 0; m < 24; m++) {
    const year = 2027 + Math.floor((2 + m) / 12)
    const month = (2 + m) % 12
    for (const tier of TIERS) {
      const { days, everyMonths } = SCHEDULE[tier.id]
      if (m % everyMonths !== 0) continue
      for (const day of days) {
        const departs = new Date(Date.UTC(year, month, day, 14, 30))
        const returns = new Date(departs.getTime() + tier.days * 86_400_000)
        const capacity = CAPACITY[tier.id]
        // Earlier departures are busier; a few are fully booked.
        const pressure = Math.max(0, 1 - m / 14)
        const held = Math.min(capacity, Math.round(capacity * pressure * (0.55 + rand() * 0.6)))
        const id = `${tier.id.slice(0, 2)}-${departs.toISOString().slice(0, 10)}`
        rows.push({ id, tier: tier.id, departs, returns, capacity, held })
      }
    }
  }
  return rows
}

async function main() {
  if (!process.env.DATABASE_URL) {
    // First deploys run before a database is attached; don't fail the build for that.
    console.warn('[migrate] DATABASE_URL is not set, skipping migration.')
    return
  }
  const pool = getPool()
  const sql = await readFile(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8')
  await pool.query(sql)

  const rows = buildSchedule()
  await pool.query(
    `INSERT INTO missions (id, tier, departs_at, returns_at, capacity, held)
     SELECT * FROM unnest($1::text[], $2::text[], $3::timestamptz[], $4::timestamptz[], $5::smallint[], $6::smallint[])
     ON CONFLICT (id) DO NOTHING`,
    [
      rows.map((r) => r.id),
      rows.map((r) => r.tier),
      rows.map((r) => r.departs.toISOString()),
      rows.map((r) => r.returns.toISOString()),
      rows.map((r) => r.capacity),
      rows.map((r) => r.held),
    ],
  )
  const { rows: count } = await pool.query<{ n: number }>('SELECT count(*)::int AS n FROM missions')
  console.log(`Schema applied. ${count[0].n} missions in schedule.`)
  await pool.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

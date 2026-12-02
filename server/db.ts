import pg from 'pg'
import { attachDatabasePool } from '@vercel/functions'

let pool: pg.Pool | undefined

/**
 * Lazily created, process-wide pool. On Vercel Fluid Compute one instance serves
 * many concurrent requests, so a small shared pool beats a client per request.
 */
export function getPool(): pg.Pool {
  if (pool) return pool
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not set')

  pool = new pg.Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  })
  // Lets the platform close idle connections before an instance is suspended.
  attachDatabasePool(pool)
  return pool
}

/** Runs `fn` inside a transaction, rolling back on any error. */
export async function withTransaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    client.release()
  }
}

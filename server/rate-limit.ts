import type { RequestHandler } from 'express'

/**
 * Fixed-window, in-memory rate limiter keyed by client IP.
 * Best effort: each serverless instance keeps its own counters, which is enough
 * to blunt form spam without adding a Redis dependency to a demo backend.
 */
export function rateLimit({ limit, windowMs }: { limit: number; windowMs: number }): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>()

  return (req, res, next) => {
    const now = Date.now()
    const key = req.ip ?? 'unknown'
    let entry = hits.get(key)
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs }
      hits.set(key, entry)
    }
    entry.count++

    if (hits.size > 5_000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
    }

    if (entry.count > limit) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)))
      return res.status(429).json({
        error: { code: 'rate_limited', message: 'Too many attempts. Please wait a few minutes and try again.' },
      })
    }
    next()
  }
}

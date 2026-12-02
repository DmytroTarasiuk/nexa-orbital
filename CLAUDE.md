# NEXA: project notes for Claude

Landing page and "Reserve a seat" flow for a fictional private orbital station.

## Stack

- **Web**: Vite 8, React 19, TypeScript (strict), Tailwind CSS v4 (CSS-first `@theme` in `src/index.css`),
  Motion (`motion/react`, used through `LazyMotion` + `m.*`), React Three Fiber + drei, Lenis, wouter,
  react-hook-form + zod.
- **API**: Express 5 in `server/`, mounted as a single Vercel Function at `api/index.ts`. PostgreSQL via `pg`.
- **Shared**: `shared/catalog.ts` (tiers, cabins, pricing, types; no dependencies) and `shared/booking.ts`
  (the zod reservation schema). Client and server import the same schema.

## Commands

- `npm run dev`: Vite on :5173 plus the API on :8787 (Vite proxies `/api`). Needs `DATABASE_URL` in `.env`.
- `npm run db:migrate`: applies `server/schema.sql` and seeds departures. Idempotent.
- `npm run typecheck`, `npm run lint`, `npm run format`, `npm run build`.

## Conventions

- Use `m.*` components, not `motion.*`. `LazyMotion` is `strict` and will throw.
- Every animation must respect reduced motion: check `useReducedMotion()` and pass `initial={false}` or skip the transform.
- Landing-page code must not import `shared/booking.ts`, `react-hook-form` or anything from `src/three/`.
  The three.js globe is lazy-loaded with `React.lazy`, and zod only loads with the reserve route.
- Server-side imports use explicit `.js` extensions (Node ESM on Vercel).
- Design tokens live in `@theme`: colours `ink*`, `fg*`, `mute`, `line*`, `flare*`, `ion`, `aurora`.
  Type scale: `text-display`, `text-headline`, `.eyebrow`.
- Copy is plain English: short sentences, no marketing filler.
- Validation rules live only in `shared/booking.ts`. Do not duplicate them in components.

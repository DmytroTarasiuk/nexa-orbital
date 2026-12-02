# NEXA: a private station in low Earth orbit

A landing page and seat-reservation flow for a fictional orbital hotel.

- **Live:** https://nexa-orbital.vercel.app
- **Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Motion · React Three Fiber · Express 5 · PostgreSQL (Neon) · Vercel

## What's inside

**Landing page** (`src/sections`)

- **Hero:** a sunrise breaking over Earth's limb, made with layered gradients and a canvas starfield with depth parallax. Includes a live station clock.
- **Journey:** a 420vh scroll-driven story (launch → orbit → station → return). Scroll drives an SVG trajectory. The craft, trail, plume, re-entry plasma, parachute and telemetry (MET, altitude, velocity) update imperatively from one motion value, with no React re-render per frame.
- **Station:** cabins, views and experiences, illustrated with procedural SVG "window views". No image requests.
- **Explore (interactive centrepiece):** a rotatable 3D dotted Earth built from Natural Earth coastlines.
  - Uses today's real day/night terminator and city lights on the night side.
  - NEXA flies a simulated 51.6° orbit with a live ground track.
  - Includes follow-cam, time acceleration and live lat/lon, land/ocean and daylight readouts.
  - three.js loads only when the section approaches the viewport, and rendering pauses offscreen.
  - On touch screens, rotation is opt-in so it never hijacks page scroll.
- **Missions:** three tiers, FAQ (accessible accordion), footer.

**Reserve a seat** (`src/pages/reserve`)

- The flow is mission date → cabin → guest details → confirmation, with direction-aware step transitions and focus management.
- The zod schema in `shared/booking.ts` is shared with the server. Errors appear on blur and clear as soon as the field is fixed. Tier rules (which cabins), capacity rules (guests ≤ sleeps ≤ seats left) and age rules are enforced on both sides.
- Departures show live seat counts, with loading skeletons, error and retry states.
- The draft is saved to `sessionStorage`, so a reload resumes where you left off.
- Submits are idempotent (an `Idempotency-Key` header), so a double click or a network retry never books twice.
- Server errors map back to fields and steps. A 409 for a sold-out date offers "choose another date".

**API** (`server/`, deployed as one Vercel Function)

| Method | Path                | Notes                                                                                                                            |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/health`       | DB ping                                                                                                                          |
| GET    | `/api/missions`     | Upcoming departures with `seatsLeft`; short CDN cache                                                                            |
| POST   | `/api/reservations` | Validates with the shared schema; `SELECT … FOR UPDATE` on the mission row to prevent overbooking; returns `NX-XXXXXX` reference |

Responses are `201` (created), `200` (idempotent replay), `404`, `409` (not enough seats), `422` (with field errors), `429` (rate limited), `400`/`413` (bad body).

## Run locally

```bash
npm install
docker run -d --name nexa-pg -e POSTGRES_USER=nexa -e POSTGRES_PASSWORD=nexa -e POSTGRES_DB=nexa -p 5433:5432 postgres:17-alpine
cp .env.example .env
npm run db:migrate
npm run dev          # web on :5173, API on :8787
```

## Deploy

The project is set up for Vercel: the Vite frontend plus `api/index.ts` (Express). Add a Neon database from the Vercel Storage tab, which sets `DATABASE_URL`. `vercel-build` runs the idempotent migration before building.

## Performance and accessibility

- The landing bundle is about 118 kB gzipped. Zod, react-hook-form and the booking flow are in a route chunk, and three.js is in a lazy chunk.
- Fonts are self-hosted variable fonts (Geist, Geist Mono, Instrument Serif) and load only the latin subset that's used.
- `prefers-reduced-motion` is honoured everywhere:
  - Motion's `reducedMotion="user"` is on.
  - Lenis smooth scroll is off.
  - Intro and scroll parallax are disabled.
  - The starfield renders a single still frame.
  - The globe stops auto-rotating and runs in real time.
- Includes a skip link, semantic landmarks, `aria-current` steppers, labelled radio groups, live regions for telemetry and errors, and visible focus rings.
- Responsive from 375 px to 1920 px.

See [AI_NOTES.md](./AI_NOTES.md) for how AI was used to build this.

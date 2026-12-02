# AI notes

## How I used Claude

I built this with **Claude Code** (Claude Opus) as an agentic pair programmer in one long session. I gave it the brief, it worked in my terminal and a Chrome window, and I made the decisions that weren't purely technical: account access, the database provider and deployment.

Claude did:

- **Architecture:** a single repo with a Vite SPA, an Express API exposed as one Vercel Function, and a shared zod contract in `shared/`.
- **Backend:** Postgres schema, seed/migration script, the reservation endpoint with row locking, idempotency keys, rate limiting and error mapping. It smoke-tested every status code with `curl` against a local Postgres in Docker.
- **Design system:** colours, type scale, fonts and motion easing in Tailwind v4 `@theme`.
- **All landing sections:** hero, scroll-driven journey, station, interactive globe, tiers, FAQ and footer, including the GLSL shaders and the orbit maths.
- **The multi-step booking flow:** react-hook-form with the shared zod schema, draft persistence, focus management, and loading/error/success states.
- **Visual QA:** it drove Chrome itself, scrolling to each section, taking screenshots, reading console errors and testing 375 px in an iframe, then fixed what it saw.
- **Performance:** it analysed the bundle with source maps and cut what didn't belong on the landing page.
- **Git and deploy:** it created the GitHub repo, pushed, and imported the project into Vercel with Neon.

## Key prompts

**1. The brief** (pasted verbatim as the first message, with this framing):

> You are senior fullstack developer. Your job is to complete this task, please take a deep research, write clean optimized code by following the best code practices. Use this my github in chrome opened, you can create repo there and commit and push code there, for deployment use free resource, either github pages or vercel.

This was followed by the task's _What to build / Quality bar / Tech / Rules_ sections and the AI_NOTES requirements.

**2. Decisions I gave when Claude asked** (paraphrased answers to its questions):

> Create the database as Neon through the Vercel Storage tab, so `DATABASE_URL` is injected automatically.

> Yes, skip the Vercel 2FA setup prompt for now.

**3. Project rules:** [`CLAUDE.md`](./CLAUDE.md) records the conventions the session settled on:

- `m.*` components under strict `LazyMotion`
- reduced motion handled in every animation
- no zod or three.js in the landing bundle
- `.js` extensions in server imports
- validation lives only in `shared/booking.ts`

## Where Claude got it wrong, and how it was fixed

| What went wrong                                                                                                                                                                 | How it was caught                       | Fix                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `useEffect(() => window.scrollTo(0, 0))`: an expression-bodied effect, which React 19 treated as returning a non-function. The page was blank with `destroy is not a function`. | Console errors on first load            | Gave the effect a block body                                                                                                      |
| `RequestError` used TS parameter properties, which `erasableSyntaxOnly` (Vite template default) rejects                                                                         | `tsc -b`                                | Explicit fields and assignments                                                                                                   |
| The hero headline (8.75 rem) overflowed on a 1568×735 laptop viewport                                                                                                           | Screenshot                              | Capped `--text-display` by `13.5svh` as well as `vw`                                                                              |
| The journey stage had a visible dark seam where a gradient overlay ended                                                                                                        | Screenshot                              | Replaced the overlay with a CSS `mask-image` fade                                                                                 |
| The globe atmosphere shader drew a ring detached from the planet, the camera was too close, and city lights covered all land on the night side                                  | Screenshots                             | Rewrote the back-face falloff (`smoothstep(0, .5, -viewN.z)`); responsive camera distance; city threshold from 30% to 14% of dots |
| `<Reveal>` (a `div`) wrapped `<li>` items inside an `<ol>`, which is invalid HTML                                                                                               | Self-review                             | Added a `useReveal()` hook and spread it onto `m.li`                                                                              |
| The main bundle was **155 kB gz** because the landing page imported zod (via the tiers/cabins data) and React Router                                                            | `vite build` and a source-map breakdown | Split a zod-free `shared/catalog.ts` and swapped React Router for wouter: **118 kB gz**                                           |
| Departures grouped by month looked empty for monthly missions (one card per heading)                                                                                            | Screenshot of step 1                    | Flat date grid with month in each card, plus "Show later departures"                                                              |
| Errors on the consent checkbox and on fields didn't clear when fixed until blur (`mode: 'onTouched'`)                                                                           | Manual run-through of the form          | A watcher re-validates only fields that currently have an error                                                                   |
| The hidden nav's CTA glow peeked below the viewport edge                                                                                                                        | Screenshot                              | Translate by `100% + 2rem` instead of `100%`                                                                                      |
| The globe telemetry `setState` re-rendered the whole R3F canvas subtree about 8 times a second                                                                                  | Self-review                             | Telemetry goes through a subscription straight to an isolated panel component                                                     |

## What I wrote or changed by hand

<!-- TODO(Dmytro): replace this section with your own account before submitting. -->

- I wrote the brief, chose the deployment and database options, and approved account actions:
  - Vercel import
  - the Neon integration
  - Vercel's email verification, which I entered myself
- Everything else in the first version of this repo was generated in the Claude Code session described above.
- _Add here any manual edits, design tweaks or copy changes you make after reviewing the code._

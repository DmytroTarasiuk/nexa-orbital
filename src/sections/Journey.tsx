import {
  AnimatePresence,
  m,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import { CHAPTERS } from '../content/journey'
import { cn } from '../lib/cn'
import { scrollTo } from '../lib/useSmoothScroll'

/* ---------- Trajectory geometry (SVG user units, viewBox 1000 × 700) ---------- */

const CX = 500
const CY = 1460
const R_EARTH = 1000
const R_ORBIT = 1130
const KM_PER_UNIT = 408 / (R_ORBIT - R_EARTH)
const STATION_DEG = 3

const smooth = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/** Polar position along the whole mission for u in [0, 1]. Angle in degrees from vertical. */
function polar(u: number): { deg: number; r: number } {
  if (u < 0.35) {
    // Gravity turn: climb steeply first, then pitch over towards horizontal.
    const t = u / 0.35
    return { deg: lerp(-24, -9, t), r: R_EARTH + (R_ORBIT - R_EARTH) * Math.sin((t * Math.PI) / 2) ** 0.7 }
  }
  if (u < 0.6) {
    const t = (u - 0.35) / 0.25
    return { deg: lerp(-9, STATION_DEG, 1 - (1 - t) ** 2), r: R_ORBIT }
  }
  // De-orbit and re-entry: shallow at first, then steep.
  const t = (u - 0.6) / 0.4
  return { deg: lerp(STATION_DEG, 23, t), r: R_ORBIT - (R_ORBIT - R_EARTH) * smooth(t) ** 1.4 }
}

function toXY({ deg, r }: { deg: number; r: number }) {
  const a = (deg * Math.PI) / 180
  return { x: CX + r * Math.sin(a), y: CY - r * Math.cos(a) }
}

function pathTo(u: number, steps = 160) {
  let d = ''
  const n = Math.max(2, Math.round(steps * u))
  for (let i = 0; i <= n; i++) {
    const { x, y } = toXY(polar((u * i) / n))
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return d
}

/** Scroll progress → mission progress. Station chapter holds the craft at the dock. */
const SCROLL_STOPS = [0, 0.25, 0.5, 0.75, 1]
const MISSION_STOPS = [0, 0.35, 0.56, 0.6, 1]

function telemetry(u: number) {
  const { r } = polar(u)
  const altitude = Math.max(0, (r - R_EARTH) * KM_PER_UNIT)
  let velocity: number
  if (u < 0.35) velocity = 7.66 * smooth(u / 0.35)
  else if (u < 0.6) velocity = 7.66
  else velocity = 7.66 * (1 - smooth(clamp01((u - 0.72) / 0.24))) + 0.0
  // Mission elapsed time, compressed for readability.
  const met = u < 0.6 ? u * 30_000 : 18_000 + (u - 0.6) * 1_400_000
  return { altitude, velocity: Math.max(0, velocity), met }
}

const fmtMet = (s: number) => {
  const d = Math.floor(s / 86_400)
  const h = Math.floor((s % 86_400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `T+ ${String(d).padStart(2, '0')}:${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/* ---------- Stage ---------- */

function useStars(count: number) {
  return useMemo(() => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    return Array.from({ length: count }, () => ({
      x: rnd() * 1000,
      y: rnd() * 520,
      r: 0.4 + rnd() * 1.1,
      o: 0.2 + rnd() * 0.6,
    }))
  }, [count])
}

function Stage({ u, chapter }: { u: MotionValue<number>; chapter: number }) {
  const trail = useRef<SVGPathElement>(null)
  const craft = useRef<SVGGElement>(null)
  const plume = useRef<SVGGElement>(null)
  const plasma = useRef<SVGGElement>(null)
  const chute = useRef<SVGGElement>(null)
  const alt = useRef<HTMLSpanElement>(null)
  const vel = useRef<HTMLSpanElement>(null)
  const met = useRef<HTMLSpanElement>(null)
  const stars = useStars(110)
  const fullPath = useMemo(() => pathTo(1, 220), [])
  const station = toXY({ deg: STATION_DEG, r: R_ORBIT })
  const karman = R_EARTH + 100 / KM_PER_UNIT

  // Imperative updates: scroll drives the SVG directly, no React re-render per frame.
  const update = (v: number) => {
    const p = toXY(polar(v))
    const ahead = toXY(polar(Math.min(1, v + 0.004)))
    const behind = toXY(polar(Math.max(0, v - 0.004)))
    const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI
    trail.current?.setAttribute('d', pathTo(v))
    craft.current?.setAttribute(
      'transform',
      `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${angle.toFixed(2)})`,
    )
    plume.current?.setAttribute('opacity', String(v < 0.34 ? 1 - smooth(clamp01((v - 0.28) / 0.06)) : 0))
    const heat = clamp01(1 - Math.abs(v - 0.82) / 0.1)
    plasma.current?.setAttribute('opacity', heat.toFixed(3))
    chute.current?.setAttribute('opacity', clamp01((v - 0.93) / 0.04).toFixed(3))
    const t = telemetry(v)
    if (alt.current) alt.current.textContent = `${t.altitude.toFixed(0).padStart(3, '0')} km`
    if (vel.current) vel.current.textContent = `${t.velocity.toFixed(2)} km/s`
    if (met.current) met.current.textContent = fmtMet(t.met)
  }
  useMotionValueEvent(u, 'change', update)

  return (
    <div className="relative size-full">
      <svg
        viewBox="0 0 1000 700"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
        role="img"
        aria-label="Diagram of the mission: launch from Earth, climb to orbit, dock with NEXA, then re-enter and splash down."
        ref={(el) => {
          // Paint the initial frame once mounted.
          if (el) requestAnimationFrame(() => update(u.get()))
        }}
      >
        <defs>
          <radialGradient id="j-earth" cx="50%" cy="0%" r="60%">
            <stop offset="0%" stopColor="#1d3f75" />
            <stop offset="30%" stopColor="#0c1a36" />
            <stop offset="100%" stopColor="#05070d" />
          </radialGradient>
          <linearGradient id="j-trail" x1="0" x2="1">
            <stop offset="0%" stopColor="#ff8a4c" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ffc48a" />
          </linearGradient>
          <radialGradient id="j-glow">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="35%" stopColor="#ffc48a" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ff8a4c" stopOpacity="0" />
          </radialGradient>
          <filter id="j-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e8eeff" opacity={s.o} />
        ))}

        {/* Atmosphere and planet. */}
        <circle
          cx={CX}
          cy={CY}
          r={R_EARTH + 14}
          fill="none"
          stroke="#5b8fff"
          strokeOpacity="0.25"
          strokeWidth="28"
          filter="url(#j-blur)"
        />
        <circle
          cx={CX}
          cy={CY}
          r={R_EARTH}
          fill="url(#j-earth)"
          stroke="#9cc2ff"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <circle cx={CX} cy={CY} r={karman} fill="none" stroke="#9cc2ff" strokeOpacity="0.18" strokeDasharray="2 6" />
        <text
          x={CX - 300}
          y={CY - karman - 8}
          className="fill-mute font-mono text-[11px] tracking-[0.14em]"
          transform={`rotate(-12 ${CX - 300} ${CY - karman})`}
        >
          KÁRMÁN LINE · 100 KM
        </text>

        {/* Orbit ring brightens during the orbit chapter. */}
        <circle
          cx={CX}
          cy={CY}
          r={R_ORBIT}
          fill="none"
          stroke="#eeece7"
          strokeDasharray="1 7"
          className="transition-[stroke-opacity] duration-700"
          strokeOpacity={chapter === 1 ? 0.55 : 0.18}
        />

        <path d={fullPath} fill="none" stroke="#eeece7" strokeOpacity="0.12" strokeWidth="1.2" strokeDasharray="4 6" />
        <path ref={trail} fill="none" stroke="url(#j-trail)" strokeWidth="2" strokeLinecap="round" />

        {/* Station */}
        <g transform={`translate(${station.x} ${station.y}) rotate(${STATION_DEG})`}>
          <circle
            r="44"
            fill="url(#j-glow)"
            className="transition-opacity duration-700"
            opacity={chapter === 2 ? 0.35 : 0}
          />
          <rect x="-26" y="-1" width="52" height="2" fill="#b9bac2" />
          <rect x="-24" y="-13" width="9" height="11" fill="#2b3d66" stroke="#7fb2ff" strokeWidth="0.6" />
          <rect x="-24" y="2" width="9" height="11" fill="#2b3d66" stroke="#7fb2ff" strokeWidth="0.6" />
          <rect x="15" y="-13" width="9" height="11" fill="#2b3d66" stroke="#7fb2ff" strokeWidth="0.6" />
          <rect x="15" y="2" width="9" height="11" fill="#2b3d66" stroke="#7fb2ff" strokeWidth="0.6" />
          <rect x="-9" y="-4" width="18" height="8" rx="4" fill="#eeece7" />
          <circle cx="0" cy="-6" r="3.2" fill="#eeece7" />
          <text x="0" y="-26" textAnchor="middle" className="fill-fg font-mono text-[11px] tracking-[0.18em]">
            NEXA
          </text>
        </g>

        {/* Craft */}
        <g ref={craft}>
          <g ref={plume}>
            <ellipse cx="-16" cy="0" rx="16" ry="4" fill="url(#j-glow)" />
          </g>
          <g ref={plasma} opacity="0">
            <ellipse cx="2" cy="0" rx="22" ry="12" fill="url(#j-glow)" filter="url(#j-blur)" />
            <path d="M8 -9 Q 30 0 8 9" fill="none" stroke="#ffc48a" strokeWidth="2" />
          </g>
          <path d="M-6 -4 L4 -5 Q 9 0 4 5 L-6 4 Z" fill="#eeece7" />
          <g ref={chute} opacity="0" transform="rotate(-90)">
            <path d="M14 -12 Q 32 0 14 12" fill="#ff8a4c" fillOpacity="0.85" />
            <path d="M6 0 L14 -12 M6 0 L14 12 M6 0 L20 0" stroke="#eeece7" strokeWidth="0.5" />
          </g>
        </g>
      </svg>

      {/* Live readout */}
      <dl className="absolute top-20 right-5 grid gap-1.5 rounded-xl border border-line bg-ink/60 px-4 py-3 font-mono text-[0.6875rem] tracking-[0.12em] uppercase backdrop-blur md:top-24 md:right-10">
        <div className="flex justify-between gap-6">
          <dt className="text-mute">MET</dt>
          <dd ref={met} className="tabular-nums">
            T+ 00:00:00
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-mute">Alt</dt>
          <dd ref={alt} className="tabular-nums">
            000 km
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-mute">Vel</dt>
          <dd ref={vel} className="tabular-nums">
            0.00 km/s
          </dd>
        </div>
      </dl>
    </div>
  )
}

/* ---------- Section ---------- */

export function Journey() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const smoothed = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  const progress = reduced ? scrollYProgress : smoothed
  const u = useTransform(progress, SCROLL_STOPS, MISSION_STOPS)
  const bar = useTransform(progress, [0, 1], ['0%', '100%'])
  const [chapter, setChapter] = useState(0)

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setChapter(Math.min(CHAPTERS.length - 1, Math.floor(v * CHAPTERS.length)))
  })

  const jumpTo = (i: number) => {
    const el = ref.current
    if (!el) return
    const top = el.offsetTop + (el.offsetHeight - window.innerHeight) * ((i + 0.5) / CHAPTERS.length)
    scrollTo(top)
  }

  const active = CHAPTERS[chapter]

  return (
    <section id="journey" ref={ref} aria-labelledby="journey-title" className="relative h-[420vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_100%,#0b1a36_0%,var(--color-ink)_60%)]" />

        <div className="absolute inset-x-0 top-0 h-[58%] md:inset-y-0 md:left-[30%] md:h-auto md:[mask-image:linear-gradient(90deg,transparent,#000_22%)]">
          <Stage u={u} chapter={chapter} />
        </div>

        <div className="relative mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-10 md:justify-center md:px-10 md:pb-0">
          <div className="max-w-md rounded-2xl bg-ink/70 p-1 backdrop-blur-sm md:bg-transparent md:p-0 md:backdrop-blur-none">
            <p className="eyebrow flex items-center gap-3">
              <span className="text-flare">01</span>
              <span className="h-px w-6 bg-line-2" />
              <span id="journey-title">The journey</span>
            </p>

            <ol className="mt-6 flex gap-1.5" aria-label="Chapters">
              {CHAPTERS.map((c, i) => (
                <li key={c.id} className="flex-1">
                  <button
                    type="button"
                    onClick={() => jumpTo(i)}
                    aria-current={i === chapter ? 'step' : undefined}
                    className={cn(
                      'w-full border-t pt-2.5 text-left font-mono text-[0.6875rem] tracking-[0.14em] uppercase transition-colors duration-500',
                      i === chapter
                        ? 'border-flare text-fg'
                        : i < chapter
                          ? 'border-fg-2/50 text-fg-2'
                          : 'border-line-2 text-mute',
                    )}
                  >
                    <span className="mr-1.5 text-mute">0{i + 1}</span>
                    {c.label}
                  </button>
                </li>
              ))}
            </ol>

            <div className="relative mt-8 min-h-[16.5rem] md:min-h-[19rem]" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={active.id}
                  initial={{ opacity: 0, y: reduced ? 0 : 18, filter: reduced ? 'none' : 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: reduced ? 0 : -12, filter: reduced ? 'none' : 'blur(6px)' }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                  <h3 className="text-[clamp(1.75rem,1.1rem+2.4vw,3.25rem)] leading-[1.02] font-medium tracking-[-0.03em] text-balance">
                    {active.title}
                  </h3>
                  <p className="mt-4 text-[0.95rem] leading-relaxed text-pretty text-fg-2 md:mt-5 md:text-base">
                    {active.body}
                  </p>
                  <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5 md:mt-8">
                    {active.stats.map((s) => (
                      <div key={s.k}>
                        <dt className="eyebrow !text-[0.625rem]">{s.k}</dt>
                        <dd className="mt-1.5 text-sm font-medium tabular-nums md:text-base">{s.v}</dd>
                      </div>
                    ))}
                  </dl>
                </m.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-px bg-line">
          <m.div className="h-full bg-flare" style={{ width: bar }} />
        </div>
      </div>
    </section>
  )
}

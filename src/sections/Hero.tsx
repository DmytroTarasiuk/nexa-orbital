import { m, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ButtonLink } from '../components/Button'
import { scrollTo } from '../lib/useSmoothScroll'
import { Starfield } from './Starfield'

const EASE = [0.16, 1, 0.3, 1] as const
const ORBIT_SECONDS = 92.6 * 60

/** Words of the headline; `serif` words get the italic accent face. */
const HEADLINE: { text: string; serif?: boolean }[][] = [
  [{ text: 'Wake' }, { text: 'up' }],
  [{ text: 'four hundred', serif: true }, { text: 'kilometres' }],
  [{ text: 'above' }, { text: 'home.' }],
]
/** Running index of each line's first word, for staggering across lines. */
const LINE_OFFSETS = HEADLINE.map((_, i) => HEADLINE.slice(0, i).reduce((n, l) => n + l.length, 0))

function StationClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const secondsIntoOrbit = (now.getTime() / 1000) % ORBIT_SECONDS
  const pct = (secondsIntoOrbit / ORBIT_SECONDS) * 100
  return (
    <>
      <span className="tabular-nums">{now.toISOString().slice(11, 19)} UTC</span>
      <span className="hidden text-mute sm:inline">·</span>
      <span className="hidden tabular-nums sm:inline">Orbit {pct.toFixed(1)}%</span>
    </>
  )
}

const TELEMETRY = [
  { k: 'Altitude', v: '408 km' },
  { k: 'Velocity', v: '7.66 km/s' },
  { k: 'One orbit', v: '92 min' },
  { k: 'Sunrises / day', v: '16' },
]

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const earthY = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '18%'])
  const copyY = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '-30%'])
  const copyOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0])

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="grain relative isolate flex h-svh min-h-[680px] flex-col overflow-hidden"
    >
      <m.div
        className="absolute inset-0 -z-20"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2.4, ease: 'easeOut' }}
      >
        <Starfield className="size-full" />
      </m.div>

      {/* Earth limb with atmosphere and a sunrise breaking over the horizon. */}
      <m.div
        aria-hidden="true"
        style={{ y: earthY }}
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-full"
      >
        <m.div
          className="absolute top-[64%] left-1/2 aspect-square w-[max(260vw,1500px)] -translate-x-1/2 rounded-full md:top-[77%] md:w-[max(190vw,2200px)]"
          style={{
            background: 'radial-gradient(circle at 50% 0%, #2a5394 0%, #12284d 7%, #081227 18%, #05070d 40%)',
            boxShadow:
              'inset 0 1.5px 0.5px rgb(210 230 255 / .75), inset 0 24px 60px -18px rgb(110 170 255 / .55), 0 -10px 60px -6px rgb(90 150 255 / .45), 0 -60px 180px -20px rgb(60 120 255 / .3)',
          }}
          initial={reduced ? false : { y: '14%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 2.2, ease: EASE }}
        />
        {/* Sunrise: a hot core and a wide anamorphic streak along the limb. */}
        <m.div
          className="absolute top-[64%] left-1/2 -translate-x-1/2 -translate-y-1/2 md:top-[77%]"
          initial={reduced ? false : { opacity: 0, scaleX: 0.2 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: 0.9, duration: 2.4, ease: EASE }}
        >
          <div className="absolute top-1/2 left-1/2 h-[3px] w-[120vw] -translate-x-1/2 -translate-y-1/2 bg-[linear-gradient(90deg,transparent,rgb(255_196_138/.7)_35%,#fff_50%,rgb(255_196_138/.7)_65%,transparent)] blur-[1px]" />
          <div className="absolute top-1/2 left-1/2 h-24 w-[70vw] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_138_76/.55),transparent)] blur-2xl" />
          <div className="absolute top-1/2 left-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,#fff,rgb(255_196_138/.6)_30%,transparent_70%)] blur-md" />
        </m.div>
      </m.div>

      <m.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-5 pt-24 pb-[30vh] md:px-10 md:pb-[25vh]"
      >
        <m.p
          className="eyebrow flex items-center gap-2"
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
        >
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-aurora opacity-70" />
            <span className="relative inline-flex size-1.5 rounded-full bg-aurora" />
          </span>
          Private orbital station · Departures from March 2027
        </m.p>

        <h1 id="hero-title" className="mt-6 text-display font-medium">
          {HEADLINE.map((line, li) => (
            <span key={li} className="block overflow-hidden pb-[0.08em]">
              {line.map((w, wi) => {
                const i = LINE_OFFSETS[li] + wi
                return (
                  <m.span
                    key={w.text}
                    className={
                      w.serif
                        ? 'mr-[0.22em] inline-block font-serif font-normal tracking-[-0.02em] text-flare-2 italic'
                        : 'mr-[0.22em] inline-block'
                    }
                    initial={reduced ? false : { y: '105%', opacity: 0, filter: 'blur(12px)' }}
                    animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 1.2, delay: 0.25 + i * 0.07, ease: EASE }}
                  >
                    {w.text}
                  </m.span>
                )
              })}
            </span>
          ))}
        </h1>

        <m.div
          className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.95, ease: EASE }}
        >
          <p className="max-w-md text-base leading-relaxed text-pretty text-fg-2 md:text-lg">
            NEXA is a private station in low Earth orbit. Sixteen sunrises a day, a cabin with your name on it, and a
            window the size of a wall.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink to="/reserve" size="lg" arrow>
              Reserve a seat
            </ButtonLink>
            <a
              href="#journey"
              onClick={(e) => {
                e.preventDefault()
                scrollTo('#journey')
              }}
              className="inline-flex h-13 items-center gap-2 rounded-full px-5 text-[0.95rem] text-fg-2 transition-colors hover:text-fg"
            >
              See the journey
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                <path
                  d="M8 3v9.5M4 8.5l4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          </div>
        </m.div>
      </m.div>

      {/* Telemetry strip sits on the night side of the planet. */}
      <m.div
        className="absolute inset-x-0 bottom-0 border-t border-white/[0.06] bg-gradient-to-t from-ink/80 to-transparent"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.4 }}
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-5 font-mono text-[0.6875rem] tracking-[0.14em] text-fg-2 uppercase md:px-10">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:gap-10">
            {TELEMETRY.map((t) => (
              <div key={t.k} className="flex gap-2">
                <dt className="text-mute">{t.k}</dt>
                <dd className="text-fg">{t.v}</dd>
              </div>
            ))}
          </dl>
          <p className="flex items-center gap-3" aria-label="Station time">
            <StationClock />
          </p>
        </div>
      </m.div>
    </section>
  )
}

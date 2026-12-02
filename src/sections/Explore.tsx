import { m, useReducedMotion } from 'motion/react'
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { SectionHeading } from '../components/SectionHeading'
import { cn } from '../lib/cn'
import { useInView } from '../lib/useInView'
import type { Telemetry } from '../three/GlobeScene'

// three.js + R3F (~250 kB gz) load only when the visitor approaches this section.
const GlobeScene = lazy(() => import('../three/GlobeScene'))

const SPEEDS = [
  { value: 1, label: 'Live' },
  { value: 120, label: '×120' },
  { value: 900, label: '×900' },
]

class WebGLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function Poster({ note }: { note?: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative aspect-square w-[min(70%,460px)] rounded-full bg-[radial-gradient(circle_at_35%_30%,#2a5394,#0c1a36_45%,#05070d_75%)] shadow-[0_0_80px_-10px_rgb(90_150_255/.45),inset_0_0_40px_rgb(110_170_255/.25)]" />
      {note && <p className="absolute bottom-6 text-sm text-mute">{note}</p>}
    </div>
  )
}

const fmtCoord = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}° ${v >= 0 ? pos : neg}`

function TelemetryPanel({ subscribe }: { subscribe: (fn: (t: Telemetry) => void) => void }) {
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null)
  useEffect(() => subscribe(setTelemetry), [subscribe])
  return (
    <div className="pointer-events-none absolute top-4 left-4 w-[min(17rem,calc(100%-2rem))] rounded-2xl border border-line bg-ink/70 p-4 backdrop-blur-md md:top-6 md:left-6 md:p-5">
      <p className="eyebrow flex items-center gap-2">
        <span className={cn('size-1.5 rounded-full', telemetry?.sunlit ? 'bg-flare-2' : 'bg-ion')} />
        Live position · simulated
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 font-mono text-xs tabular-nums">
        <div>
          <dt className="text-mute">LAT</dt>
          <dd className="mt-0.5">{telemetry ? fmtCoord(telemetry.lat, 'N', 'S') : '—'}</dd>
        </div>
        <div>
          <dt className="text-mute">LON</dt>
          <dd className="mt-0.5">{telemetry ? fmtCoord(telemetry.lon, 'E', 'W') : '—'}</dd>
        </div>
        <div>
          <dt className="text-mute">BELOW</dt>
          <dd className="mt-0.5">{telemetry ? (telemetry.overLand ? 'Land' : 'Ocean') : '—'}</dd>
        </div>
        <div>
          <dt className="text-mute">LIGHT</dt>
          <dd className="mt-0.5">{telemetry ? (telemetry.sunlit ? 'Daylight' : 'Night pass') : '—'}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-mute">SIM TIME</dt>
          <dd className="mt-0.5">
            {telemetry ? new Date(telemetry.simTime * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : '—'}
          </dd>
        </div>
      </dl>
    </div>
  )
}

export function Explore() {
  const reduced = useReducedMotion() ?? false
  const section = useRef<HTMLElement>(null)
  const near = useInView(section, { rootMargin: '600px 0px' })
  const visible = useInView(section, { once: false })
  const [chosenSpeed, setSpeed] = useState(120)
  // Reduced motion: real-time by default, so the station barely drifts unless the visitor asks.
  const [speedTouched, setSpeedTouched] = useState(false)
  const speed = reduced && !speedTouched ? 1 : chosenSpeed
  const [follow, setFollow] = useState(false)
  const [coarse, setCoarse] = useState(false)
  const [touchActive, setTouchActive] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const sync = () => setCoarse(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Telemetry arrives several times a second. Route it straight to the panel so the
  // canvas subtree never re-renders because of it.
  const listener = useRef<(t: Telemetry) => void>(() => {})
  const onTelemetry = useCallback((t: Telemetry) => listener.current(t), [])
  const subscribe = useCallback((fn: (t: Telemetry) => void) => {
    listener.current = fn
  }, [])

  // On touch screens, dragging the globe would hijack page scroll, so rotation is opt-in.
  const interactive = !coarse || touchActive

  return (
    <section
      id="explore"
      ref={section}
      aria-labelledby="explore-title"
      className="relative overflow-hidden border-y border-line bg-ink-1 py-28 md:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading
          index="03"
          label="Explore"
          title={
            <span id="explore-title">
              Where is NEXA <em className="font-serif font-normal text-flare-2">right now?</em>
            </span>
          }
          lede="This is a simulation of the station's orbit, running on today's date with the real day and night. Drag to turn the globe, scroll to zoom, or speed up time and watch the ground track move."
        />
      </div>

      <div className="relative mx-auto mt-12 max-w-[1440px] px-5 md:mt-16 md:px-10">
        <div className="relative h-[min(78svh,760px)] min-h-[460px] overflow-hidden rounded-3xl border border-line bg-[radial-gradient(80%_70%_at_50%_45%,#0d1730,var(--color-ink)_70%)]">
          {near ? (
            <WebGLBoundary
              fallback={<Poster note="Your browser could not start WebGL, so here is a still image instead." />}
            >
              <Suspense fallback={<Poster />}>
                <m.div
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 1.2 }}
                >
                  <GlobeScene
                    active={visible}
                    speed={speed}
                    follow={follow}
                    interactive={interactive}
                    reduced={reduced}
                    onFollowChange={setFollow}
                    onTelemetry={onTelemetry}
                  />
                </m.div>
              </Suspense>
            </WebGLBoundary>
          ) : (
            <Poster />
          )}

          <TelemetryPanel subscribe={subscribe} />

          {/* Controls */}
          <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 md:inset-x-6 md:bottom-6">
            <div
              role="radiogroup"
              aria-label="Simulation speed"
              className="flex rounded-full border border-line bg-ink/70 p-1 backdrop-blur-md"
            >
              {SPEEDS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={speed === s.value}
                  onClick={() => {
                    setSpeed(s.value)
                    setSpeedTouched(true)
                  }}
                  className={cn(
                    'relative rounded-full px-3.5 py-1.5 font-mono text-[0.6875rem] tracking-[0.12em] uppercase transition-colors',
                    speed === s.value ? 'text-ink' : 'text-fg-2 hover:text-fg',
                  )}
                >
                  {speed === s.value && (
                    <m.span
                      layoutId="speed-pill"
                      className="absolute inset-0 rounded-full bg-fg"
                      transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              {coarse && (
                <button
                  type="button"
                  onClick={() => setTouchActive((v) => !v)}
                  aria-pressed={touchActive}
                  className={cn(
                    'rounded-full border px-4 py-2 text-[0.8125rem] backdrop-blur-md transition-colors',
                    touchActive ? 'border-flare/60 bg-flare/15 text-fg' : 'border-line bg-ink/70 text-fg-2',
                  )}
                >
                  {touchActive ? 'Done' : 'Rotate globe'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setFollow((f) => !f)}
                aria-pressed={follow}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[0.8125rem] backdrop-blur-md transition-colors',
                  follow ? 'border-flare/60 bg-flare/15 text-fg' : 'border-line bg-ink/70 text-fg-2 hover:text-fg',
                )}
              >
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                  <circle cx="8" cy="8" r="2.2" fill="currentColor" />
                  <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                {follow ? 'Following NEXA' : 'Follow NEXA'}
              </button>
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs text-mute">
          Coastlines from Natural Earth. Altitude is drawn at twice scale so the orbit is easy to see.
        </p>
      </div>
    </section>
  )
}

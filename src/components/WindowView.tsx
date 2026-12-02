import { useId, useMemo } from 'react'
import { cn } from '../lib/cn'

export type Scene = 'sunrise' | 'aurora' | 'night' | 'storm' | 'day'
export type Frame = 'port' | 'dome' | 'panorama' | 'none'

function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

/**
 * Illustrated view of Earth through a station window. Pure SVG so it is crisp,
 * tiny over the wire and needs no image requests.
 */
export function WindowView({
  scene,
  frame = 'none',
  className,
  seed = 3,
}: {
  scene: Scene
  frame?: Frame
  className?: string
  seed?: number
}) {
  const id = useId().replace(/:/g, '')
  const { stars, lights } = useMemo(() => {
    const r = seeded(seed * 7919)
    return {
      stars: Array.from({ length: 60 }, () => ({ x: r() * 400, y: r() * 230, s: 0.3 + r() * 0.9, o: 0.2 + r() * 0.7 })),
      // City lights cluster along "coastlines" for a believable night side.
      lights: Array.from({ length: 180 }, (_, i) => {
        const band = i % 3
        const x = r() * 400
        const base = 330 + band * 40 + Math.sin(x / (40 + band * 13) + band) * 22
        return { x, y: base + (r() - 0.5) * 26, s: 0.4 + r() * 1.2, o: 0.35 + r() * 0.65 }
      }),
    }
  }, [seed])

  // Hurricane: a logarithmic-ish spiral, flattened for the oblique view.
  const spiral = useMemo(() => {
    let d = ''
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * Math.PI * 4.2
      const r = 5 + t * 11
      d += `${i ? 'L' : 'M'}${(190 + r * Math.cos(t)).toFixed(1)} ${(375 + r * Math.sin(t) * 0.34).toFixed(1)}`
    }
    return d
  }, [])

  const earth =
    scene === 'day'
      ? ['#5d9be8', '#2c64b8', '#123a7a']
      : scene === 'storm'
        ? ['#2a4f86', '#142c55', '#0a1630']
        : scene === 'sunrise'
          ? ['#1d3d70', '#0d1d3c', '#060b18']
          : ['#0f2244', '#08142b', '#04070f']

  return (
    <svg
      viewBox="0 0 400 500"
      className={cn('block', className)}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id={`${id}-earth`} cx="50%" cy="0%" r="75%">
          <stop offset="0%" stopColor={earth[0]} />
          <stop offset="45%" stopColor={earth[1]} />
          <stop offset="100%" stopColor={earth[2]} />
        </radialGradient>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#03040a" />
          <stop offset="100%" stopColor={scene === 'sunrise' ? '#1a1030' : '#060a18'} />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0%" stopColor="#fff" />
          <stop offset="25%" stopColor="#ffe2c2" />
          <stop offset="60%" stopColor="#ff8a4c" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ff8a4c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-aurora`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#6ef2c1" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#3fbf9a" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#9b6bff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id={`${id}-soft`}>
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
        <clipPath id={`${id}-earthclip`}>
          <circle cx="200" cy="1120" r="860" />
        </clipPath>
      </defs>

      <rect width="400" height="500" fill={`url(#${id}-sky)`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.o} />
      ))}

      {/* Atmosphere glow then planet */}
      <circle
        cx="200"
        cy="1120"
        r="872"
        fill="none"
        stroke="#6aa0ff"
        strokeWidth="14"
        opacity="0.5"
        filter={`url(#${id}-blur)`}
      />
      <circle cx="200" cy="1120" r="860" fill={`url(#${id}-earth)`} />
      <circle cx="200" cy="1120" r="860" fill="none" stroke="#bcd6ff" strokeWidth="1.2" opacity="0.8" />

      {scene === 'sunrise' && (
        <g>
          <ellipse cx="290" cy="262" rx="180" ry="7" fill="#ffc48a" opacity="0.8" filter={`url(#${id}-soft)`} />
          <circle cx="290" cy="262" r="70" fill={`url(#${id}-sun)`} />
          <rect x="0" y="258" width="400" height="2" fill="#ffe2c2" opacity="0.6" />
        </g>
      )}

      {scene === 'aurora' && (
        <g clipPath={`url(#${id}-earthclip)`} opacity="0.95">
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M-20 ${330 + i * 18} C 80 ${270 + i * 10}, 160 ${360 - i * 8}, 240 ${300 + i * 6} S 380 ${280 + i * 14}, 430 ${320 + i * 10} L 430 ${380 + i * 18} C 330 ${360 + i * 8}, 250 ${400 - i * 4}, 160 ${380 + i * 8} S 40 ${380 + i * 4}, -20 ${400 + i * 10} Z`}
              fill={`url(#${id}-aurora)`}
              filter={`url(#${id}-soft)`}
              opacity={0.6 - i * 0.15}
            />
          ))}
        </g>
      )}

      {(scene === 'night' || scene === 'aurora') && (
        <g clipPath={`url(#${id}-earthclip)`}>
          {lights.map((l, i) => (
            <circle
              key={i}
              cx={l.x}
              cy={l.y}
              r={l.s * 0.7}
              fill="#ffcf8a"
              opacity={l.o * (scene === 'aurora' ? 0.5 : 1)}
            />
          ))}
        </g>
      )}

      {scene === 'storm' && (
        <g clipPath={`url(#${id}-earthclip)`}>
          <path
            d={spiral}
            fill="none"
            stroke="#e6eeff"
            strokeWidth="9"
            strokeLinecap="round"
            opacity="0.5"
            filter={`url(#${id}-soft)`}
          />
          <path d={spiral} fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
          <circle cx="282" cy="430" r="14" fill="#cfe0ff" opacity="0.8" filter={`url(#${id}-blur)`} />
        </g>
      )}

      {scene === 'day' && (
        <g clipPath={`url(#${id}-earthclip)`} opacity="0.9">
          <path
            d="M-10 330 C 60 300 120 340 190 320 S 320 290 410 330 L 410 360 C 300 340 230 380 150 360 S 30 350 -10 370 Z"
            fill="#eef4ff"
            opacity="0.55"
            filter={`url(#${id}-soft)`}
          />
          <path
            d="M40 420 C 120 390 160 440 260 410 S 360 420 420 400"
            fill="none"
            stroke="#eef4ff"
            strokeWidth="10"
            opacity="0.4"
            filter={`url(#${id}-soft)`}
          />
          <path d="M120 470 C 170 440 230 470 290 450 L 300 520 L 110 520 Z" fill="#7a6a4a" opacity="0.55" />
        </g>
      )}

      {/* Window frames */}
      {frame === 'port' && (
        <>
          <path d="M0 0H400V500H0Z M200 70 a170 170 0 1 0 0.01 0Z" fill="#0b0d14" fillRule="evenodd" />
          <circle cx="200" cy="240" r="170" fill="none" stroke="#2a2f40" strokeWidth="14" />
          <circle cx="200" cy="240" r="160" fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="2" />
        </>
      )}
      {frame === 'dome' && (
        <>
          <path
            d="M0 0H400V500H0Z M200 60 L330 120 L372 250 L330 380 L200 440 L70 380 L28 250 L70 120 Z"
            fill="#0b0d14"
            fillRule="evenodd"
          />
          <path
            d="M200 60 L330 120 L372 250 L330 380 L200 440 L70 380 L28 250 L70 120 Z"
            fill="none"
            stroke="#2a2f40"
            strokeWidth="10"
          />
          <path
            d="M200 160 L265 190 L286 250 L265 310 L200 340 L135 310 L114 250 L135 190 Z"
            fill="none"
            stroke="#2a2f40"
            strokeWidth="6"
          />
          {[
            [200, 60, 200, 160],
            [330, 120, 265, 190],
            [372, 250, 286, 250],
            [330, 380, 265, 310],
            [200, 440, 200, 340],
            [70, 380, 135, 310],
            [28, 250, 114, 250],
            [70, 120, 135, 190],
          ].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2a2f40" strokeWidth="6" />
          ))}
        </>
      )}
      {frame === 'panorama' && (
        <>
          <path
            d="M0 0H400V500H0Z M30 70 H370 Q 386 70 386 86 V 414 Q 386 430 370 430 H 30 Q 14 430 14 414 V 86 Q 14 70 30 70 Z"
            fill="#0b0d14"
            fillRule="evenodd"
          />
          <rect x="14" y="70" width="372" height="360" rx="16" fill="none" stroke="#2a2f40" strokeWidth="8" />
          <line x1="138" y1="70" x2="138" y2="430" stroke="#2a2f40" strokeWidth="5" />
          <line x1="262" y1="70" x2="262" y2="430" stroke="#2a2f40" strokeWidth="5" />
        </>
      )}
    </svg>
  )
}

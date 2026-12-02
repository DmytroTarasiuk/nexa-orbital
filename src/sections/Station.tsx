import { CABINS, type CabinId } from '../../shared/catalog'
import { m } from 'motion/react'
import { Reveal, useReveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { WindowView, type Frame, type Scene } from '../components/WindowView'
import { formatUsdCompact } from '../lib/format'

const CABIN_ART: Record<CabinId, { scene: Scene; frame: Frame }> = {
  berth: { scene: 'night', frame: 'port' },
  cupola: { scene: 'sunrise', frame: 'dome' },
  observatory: { scene: 'day', frame: 'panorama' },
}

const VIEWS: { scene: Scene; title: string; time: string; body: string }[] = [
  {
    scene: 'sunrise',
    title: 'Sunrise, every 92 minutes',
    time: '06:12 GMT · over the Pacific',
    body: 'A thin blue line, then a gold one, then the whole horizon catches light.',
  },
  {
    scene: 'aurora',
    title: 'Aurora from above',
    time: '22:40 GMT · 62° S',
    body: 'You look down on curtains of green moving below you.',
  },
  {
    scene: 'night',
    title: 'Cities after dark',
    time: '01:05 GMT · over the Nile',
    body: 'Rivers and coastlines traced in amber, with lightning flashing at the edges.',
  },
  {
    scene: 'storm',
    title: 'Storms you can see whole',
    time: '15:30 GMT · Gulf of Mexico',
    body: 'A hurricane is a slow white spiral, two hundred kilometres wide and completely silent.',
  },
]

const EXPERIENCES = [
  { title: 'Cupola hours', body: 'Private time under the dome, timed to the passes you choose.', meta: 'Daily' },
  {
    title: 'Zero-g dining',
    body: 'A tasting menu built for microgravity. Yes, the soup floats.',
    meta: 'Every evening',
  },
  {
    title: 'Orbital photography',
    body: 'Lenses, mounts and a coach who has shot ten thousand frames of Earth.',
    meta: '3 sessions',
  },
  {
    title: 'Calls home',
    body: 'Video calls over laser link, with your home city passing underneath.',
    meta: 'Unlimited',
  },
  {
    title: 'EVA observation',
    body: 'Watch a crew spacewalk from the airlock window, with live audio.',
    meta: 'Apogee',
  },
]

export function Station() {
  return (
    <section
      id="station"
      aria-labelledby="station-title"
      className="relative mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-40"
    >
      <SectionHeading
        index="02"
        label="The station"
        title={
          <span id="station-title">
            A hotel, if hotels came with <em className="font-serif font-normal text-flare-2">this view.</em>
          </span>
        }
        lede="NEXA takes up to nine guests at a time, with three crew. Each cabin is quiet and warm, and every one has a window facing Earth."
      />

      {/* Cabins */}
      <div className="mt-20 grid gap-5 md:mt-28 md:grid-cols-3 md:gap-6">
        {CABINS.map((c, i) => (
          <Reveal key={c.id} delay={i * 0.08}>
            <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-ink-1 transition-colors duration-500 hover:border-line-2">
              <div className="relative aspect-[5/4] overflow-hidden bg-[#0b0d14] md:aspect-[4/5]">
                <WindowView
                  {...CABIN_ART[c.id]}
                  seed={i + 2}
                  className="size-full transition-transform duration-[1.6s] ease-(--ease-out-expo) group-hover:scale-[1.05]"
                />
                <span className="absolute top-4 left-4 rounded-full border border-line-2 bg-ink/60 px-3 py-1 font-mono text-[0.625rem] tracking-[0.14em] text-fg-2 uppercase backdrop-blur">
                  {c.window}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6 md:p-7">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-xl font-medium tracking-tight">{c.name}</h3>
                  <span className="font-mono text-xs text-mute">0{i + 1}</span>
                </div>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-pretty text-fg-2">{c.summary}</p>
                <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-line pt-5 text-sm">
                  <div>
                    <dt className="eyebrow !text-[0.625rem]">Space</dt>
                    <dd className="mt-1 tabular-nums">{c.area} m²</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-[0.625rem]">Sleeps</dt>
                    <dd className="mt-1 tabular-nums">{c.sleeps}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-[0.625rem]">Upgrade</dt>
                    <dd className="mt-1 tabular-nums">
                      {c.supplement ? `+${formatUsdCompact(c.supplement)}` : 'Included'}
                    </dd>
                  </div>
                </dl>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      {/* Views */}
      <div className="mt-32 md:mt-44">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <h3 className="max-w-2xl text-[clamp(1.75rem,1.2rem+2vw,3rem)] leading-[1.05] font-medium tracking-[-0.03em] text-balance">
              Sixteen sunrises a day, and plenty to see between them.
            </h3>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-fg-2">
              The station goes round the planet every 92 minutes, so you see the same ocean in daylight and in the dark
              on the same afternoon.
            </p>
          </Reveal>
        </div>

        <div className="-mx-5 mt-12 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
          {VIEWS.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.06} className="w-[78%] shrink-0 snap-start sm:w-[46%] md:w-auto">
              <figure className="group">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-line">
                  <WindowView
                    scene={v.scene}
                    seed={i + 11}
                    className="size-full transition-transform duration-[1.6s] ease-(--ease-out-expo) group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 left-3 font-mono text-[0.625rem] tracking-[0.14em] text-fg/80 uppercase">
                    {v.time}
                  </span>
                </div>
                <figcaption className="mt-4">
                  <p className="font-medium">{v.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-pretty text-mute">{v.body}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Experiences */}
      <div className="mt-32 grid gap-12 md:mt-44 md:grid-cols-12">
        <Reveal className="md:col-span-4">
          <h3 className="text-[clamp(1.75rem,1.2rem+2vw,3rem)] leading-[1.05] font-medium tracking-[-0.03em]">
            Things to do <em className="font-serif font-normal text-flare-2">up there</em>
          </h3>
          <p className="mt-5 max-w-xs text-fg-2">
            Every stay comes with a crew host who plans your days around the passes you want to see.
          </p>
        </Reveal>
        <ol className="md:col-span-8">
          {EXPERIENCES.map((e, i) => (
            <Experience key={e.title} index={i} {...e} />
          ))}
        </ol>
      </div>
    </section>
  )
}

function Experience({ index, title, body, meta }: (typeof EXPERIENCES)[number] & { index: number }) {
  return (
    <m.li
      {...useReveal(index * 0.05)}
      className="group grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-line py-6 last:border-b md:grid-cols-[3rem_1fr_1.4fr_auto] md:items-baseline md:gap-x-8"
    >
      <span className="font-mono text-xs text-mute transition-colors group-hover:text-flare">0{index + 1}</span>
      <p className="text-lg font-medium tracking-tight">{title}</p>
      <p className="col-start-2 mt-1.5 text-[0.9375rem] leading-relaxed text-fg-2 md:col-start-auto md:mt-0">{body}</p>
      <span className="col-start-2 mt-3 font-mono text-[0.6875rem] tracking-[0.14em] text-mute uppercase md:col-start-auto md:mt-0">
        {meta}
      </span>
    </m.li>
  )
}

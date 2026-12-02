import { TIERS } from '../../shared/catalog'
import { ButtonLink } from '../components/Button'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { cn } from '../lib/cn'
import { formatUsdCompact } from '../lib/format'

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="mt-1 size-3.5 shrink-0 text-flare" aria-hidden="true">
      <path
        d="M3.5 8.5l3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Missions() {
  return (
    <section
      id="missions"
      aria-labelledby="missions-title"
      className="relative mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-40"
    >
      <SectionHeading
        index="04"
        label="Missions"
        title={
          <span id="missions-title">
            Three ways <em className="font-serif font-normal text-flare-2">to go up.</em>
          </span>
        }
        lede="Every mission includes training, flights, medical cover and a crew host. They differ in how long you stay and which cabins you can choose."
      />

      <div className="mt-16 grid gap-5 md:mt-24 lg:grid-cols-3 lg:gap-6">
        {TIERS.map((t, i) => (
          <Reveal key={t.id} delay={i * 0.08} className="h-full">
            <article
              className={cn(
                'relative flex h-full flex-col rounded-3xl border p-7 md:p-9',
                t.featured
                  ? 'border-flare/40 bg-[linear-gradient(180deg,rgb(255_138_76/.10),transparent_45%),var(--color-ink-1)] shadow-[0_30px_80px_-40px_rgb(255_138_76/.5)]'
                  : 'border-line bg-ink-1',
              )}
            >
              {t.featured && (
                <span className="absolute top-6 right-6 rounded-full bg-flare/15 px-3 py-1 font-mono text-[0.625rem] tracking-[0.14em] text-flare-2 uppercase">
                  Most chosen
                </span>
              )}
              <p className="eyebrow">
                {t.days} days · {t.orbits} orbits
              </p>
              <h3 className="mt-5 text-4xl font-medium tracking-[-0.03em]">{t.name}</h3>
              <p className="mt-3 min-h-[3rem] text-pretty text-fg-2">{t.tagline}</p>

              <p className="mt-8 flex items-baseline gap-2">
                <span className="text-sm text-mute">from</span>
                <span className="text-4xl font-medium tracking-tight tabular-nums">{formatUsdCompact(t.price)}</span>
                <span className="text-sm text-mute">/ guest</span>
              </p>

              <ul className="mt-8 space-y-3 border-t border-line pt-8 text-[0.9375rem] text-fg-2">
                {t.includes.map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check />
                    {item}
                  </li>
                ))}
              </ul>

              <ButtonLink
                to={`/reserve?tier=${t.id}`}
                variant={t.featured ? 'primary' : 'ghost'}
                size="lg"
                arrow
                className="mt-10 w-full lg:mt-auto"
                aria-label={`Reserve a seat on ${t.name}`}
              >
                Reserve {t.name}
              </ButtonLink>
            </article>
          </Reveal>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-mute">
        Reserving costs nothing. A mission advisor will contact you within two working days to confirm medical screening
        and a deposit.
      </p>
    </section>
  )
}

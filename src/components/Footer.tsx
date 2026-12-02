import { ButtonLink } from './Button'
import { Reveal } from './Reveal'
import { LogoMark } from './Logo'

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      ['Journey', '#journey'],
      ['Station', '#station'],
      ['Live orbit', '#explore'],
      ['Missions', '#missions'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About', '#'],
      ['Safety', '#faq'],
      ['Careers', '#'],
      ['Press', '#'],
    ],
  },
  {
    title: 'Contact',
    links: [
      ['Mission advisors', '#'],
      ['Partners', '#'],
      ['Privacy', '#'],
      ['Terms', '#'],
    ],
  },
] as const

const YEAR = new Date().getFullYear()

export function Footer({ cta = true }: { cta?: boolean }) {
  return (
    <footer className="relative overflow-hidden border-t border-line">
      {cta && (
        <div className="relative mx-auto max-w-[1440px] px-5 pt-28 pb-20 text-center md:px-10 md:pt-40 md:pb-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-full left-1/2 h-[60vw] w-[120vw] -translate-x-1/2 -translate-y-1/3 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_138_76/.14),transparent)] blur-3xl"
          />
          <Reveal>
            <p className="eyebrow">Next departure · 2 March 2027</p>
          </Reveal>
          <Reveal delay={0.06}>
            <h2 className="mx-auto mt-6 max-w-4xl text-headline font-medium text-balance">
              Your seat is <em className="font-serif font-normal text-flare-2">waiting.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.12} className="mt-10 flex justify-center">
            <ButtonLink to="/reserve" size="lg" arrow>
              Reserve a seat
            </ButtonLink>
          </Reveal>
        </div>
      )}

      <div className="relative mx-auto grid max-w-[1440px] gap-12 border-t border-line px-5 py-14 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <LogoMark className="size-9 text-fg" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-mute">
            NEXA Orbital is a concept project. No real launches, prices or bookings, though the reservation API does
            store what you submit.
          </p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title} className="md:col-span-2">
            <p className="eyebrow">{c.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <a href={href} className="text-fg-2 transition-colors hover:text-fg">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div aria-hidden="true" className="relative overflow-hidden select-none">
        <p className="translate-y-[18%] text-center text-[27vw] leading-none font-semibold tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/.09)]">
          NEXA
        </p>
      </div>
      <div className="relative mx-auto flex max-w-[1440px] flex-col justify-between gap-2 border-t border-line px-5 py-6 font-mono text-[0.6875rem] tracking-[0.12em] text-mute uppercase sm:flex-row md:px-10">
        <span>© {YEAR} NEXA Orbital</span>
        <span>Built at 408 km · 51.6° inclination</span>
      </div>
    </footer>
  )
}

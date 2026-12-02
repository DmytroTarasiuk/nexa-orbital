import { Footer } from '../components/Footer'
import { Nav } from '../components/Nav'
import { useSmoothScroll } from '../lib/useSmoothScroll'
import { Explore } from '../sections/Explore'
import { Faq } from '../sections/Faq'
import { Hero } from '../sections/Hero'
import { Journey } from '../sections/Journey'
import { Missions } from '../sections/Missions'
import { Station } from '../sections/Station'

export function Landing() {
  useSmoothScroll()
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Journey />
        <Station />
        <Explore />
        <Missions />
        <Faq />
      </main>
      <Footer />
    </>
  )
}

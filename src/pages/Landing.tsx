import { Nav } from '../components/Nav'
import { useSmoothScroll } from '../lib/useSmoothScroll'
import { Hero } from '../sections/Hero'
import { Explore } from '../sections/Explore'
import { Journey } from '../sections/Journey'
import { Station } from '../sections/Station'

export function Landing() {
  useSmoothScroll()
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Journey />
        <Station />
        <Explore />
        <div className="h-screen" />
      </main>
    </>
  )
}

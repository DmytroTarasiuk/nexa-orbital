import { AnimatePresence, m, useMotionValueEvent, useScroll } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { cn } from '../lib/cn'
import { scrollTo } from '../lib/useSmoothScroll'
import { ButtonLink } from './Button'
import { Logo } from './Logo'

const LINKS = [
  { href: '#journey', label: 'Journey' },
  { href: '#station', label: 'Station' },
  { href: '#explore', label: 'Explore' },
  { href: '#missions', label: 'Missions' },
  { href: '#faq', label: 'FAQ' },
]

export function Nav() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 24)
    // Tuck the bar away while reading downwards, bring it back on any upward scroll.
    setHidden(y > 640 && y > prev + 4)
    if (y < prev - 4) setHidden(false)
  })

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    scrollTo(href)
    history.replaceState(null, '', href)
  }

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500 ease-(--ease-out-expo)',
          scrolled ? 'border-b border-line bg-ink/70 backdrop-blur-xl' : 'border-b border-transparent',
          hidden && !open && '-translate-y-[calc(100%+2rem)]',
        )}
      >
        <nav
          aria-label="Primary"
          className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:px-10"
        >
          <Link href="/" aria-label="NEXA home" onClick={() => scrollTo(0)}>
            <Logo />
          </Link>

          <ul className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={go(l.href)}
                  className="rounded-full px-3.5 py-2 text-[0.8125rem] text-fg-2 transition-colors hover:text-fg"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <ButtonLink to="/reserve" size="sm" className="hidden sm:inline-flex">
              Reserve a seat
            </ButtonLink>
            <button
              type="button"
              className="relative grid size-10 place-items-center rounded-full ring-1 ring-line-2 md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((o) => !o)}
            >
              <span
                className={cn(
                  'absolute h-px w-4 bg-fg transition-transform duration-300',
                  open ? 'rotate-45' : '-translate-y-[3px]',
                )}
              />
              <span
                className={cn(
                  'absolute h-px w-4 bg-fg transition-transform duration-300',
                  open ? '-rotate-45' : 'translate-y-[3px]',
                )}
              />
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            className="fixed inset-0 z-40 flex flex-col justify-between bg-ink/95 px-5 pt-24 pb-10 backdrop-blur-xl md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ul className="flex flex-col">
              {LINKS.map((l, i) => (
                <m.li
                  key={l.href}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.04, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="border-b border-line"
                >
                  <a
                    href={l.href}
                    onClick={go(l.href)}
                    className="flex items-baseline justify-between py-5 text-3xl font-medium tracking-tight"
                  >
                    {l.label}
                    <span className="font-mono text-xs text-mute">0{i + 1}</span>
                  </a>
                </m.li>
              ))}
            </ul>
            <ButtonLink to="/reserve" size="lg" arrow onClick={() => setOpen(false)}>
              Reserve a seat
            </ButtonLink>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}

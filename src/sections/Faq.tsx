import { AnimatePresence, m } from 'motion/react'
import { useId, useState } from 'react'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { cn } from '../lib/cn'

const FAQS = [
  {
    q: 'Do I need to be an astronaut, or very fit?',
    a: 'No. If you can climb three flights of stairs and pass a standard aviation medical, you are very likely eligible. Our flight surgeons screen every guest and adapt training to you.',
  },
  {
    q: 'What does preparation involve?',
    a: 'Between six and sixteen weeks depending on the mission. It is mostly remote, with one residential week at our training centre: centrifuge runs, parabolic flights, emergency drills and plenty of time with your crew.',
  },
  {
    q: 'How safe is it?',
    a: 'NEXA flies on crew-rated vehicles with a full launch-abort system. The station has two independent life-support loops, a safe-haven module, and a return capsule docked at all times. A medical officer is always aboard.',
  },
  {
    q: 'Can I stay in touch with home?',
    a: 'Yes. Optical laser links give you broadband most of the time, so you can make video calls, send messages and share photos. There are short planned blackouts as the station hands over between ground stations.',
  },
  {
    q: 'What happens after I reserve?',
    a: 'Reserving is free and does not commit you to anything. A mission advisor will call within two working days to talk through medical screening, your preparation plan and a refundable deposit.',
  },
  {
    q: 'Can I change my date or cancel?',
    a: 'Dates can be moved free of charge up to 120 days before launch. Deposits are fully refundable until your medical clearance, and partly refundable after that.',
  },
]

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  const baseId = useId()

  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-40">
      <SectionHeading index="05" label="FAQ" title={<span id="faq-title">Questions people ask us.</span>} />

      <div className="mt-14 grid md:mt-20 md:grid-cols-12">
        <div className="md:col-span-9 md:col-start-4">
          {FAQS.map((f, i) => {
            const isOpen = open === i
            const panelId = `${baseId}-panel-${i}`
            const buttonId = `${baseId}-button-${i}`
            return (
              <Reveal key={f.q} delay={i * 0.04} className="border-t border-line last:border-b">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left md:py-7"
                  >
                    <span
                      className={cn(
                        'text-lg font-medium tracking-tight transition-colors md:text-xl',
                        isOpen ? 'text-fg' : 'text-fg-2 group-hover:text-fg',
                      )}
                    >
                      {f.q}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'relative grid size-8 shrink-0 place-items-center rounded-full border transition-colors duration-300',
                        isOpen ? 'border-flare/50 bg-flare/10' : 'border-line-2',
                      )}
                    >
                      <span className="absolute h-px w-3 bg-fg" />
                      <span
                        className={cn(
                          'absolute h-3 w-px bg-fg transition-transform duration-300',
                          isOpen && 'scale-y-0',
                        )}
                      />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <m.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pr-12 pb-7 leading-relaxed text-pretty text-fg-2">{f.a}</p>
                    </m.div>
                  )}
                </AnimatePresence>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

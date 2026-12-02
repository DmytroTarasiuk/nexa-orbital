import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, m, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { FormProvider, useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { Link, useSearchParams } from 'wouter'
import {
  cabinById,
  reservationSchema,
  TIER_IDS,
  tierById,
  type ReservationPayload,
  type ReservationResult,
  type TierId,
} from '../../../shared/booking'
import { Button } from '../../components/Button'
import { Logo } from '../../components/Logo'
import { api, RequestError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { formatDay, formatUsdCompact } from '../../lib/format'
import { clearDraft, loadDraft, saveDraft } from './draft'
import { Spinner } from './fields'
import { CabinStep } from './steps/CabinStep'
import { GuestStep } from './steps/GuestStep'
import { MissionStep } from './steps/MissionStep'
import { ReviewStep } from './steps/ReviewStep'
import { Success } from './Success'
import { Summary } from './Summary'
import { STEPS, stepForField, type FormValues } from './types'
import { useMissions } from './useMissions'

const COPY = [
  { title: 'When would you like to fly?', sub: 'Pick a mission, then a departure date. Seat counts are live.' },
  { title: 'Choose your cabin.', sub: 'Every cabin has a window facing Earth. The larger ones cost more.' },
  { title: 'Tell us about yourself.', sub: 'We only use this to contact you about this reservation.' },
  { title: 'Check and confirm.', sub: 'Look over everything before you send it. You can still change any of it.' },
]

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; error: RequestError }
  | { status: 'success'; result: ReservationResult; firstName: string }

const isTier = (v: string | null): v is TierId => !!v && (TIER_IDS as readonly string[]).includes(v)

export default function ReservePage() {
  const reduced = useReducedMotion()
  const [params, setParams] = useSearchParams()

  // Resume an in-progress reservation, unless the visitor arrived from a different tier's CTA.
  const initial = useMemo(() => {
    const draft = loadDraft()
    const fromUrl = params.get('tier')
    const tier: TierId = isTier(fromUrl) ? fromUrl : (draft?.tier ?? 'zenith')
    const sameTier = draft?.tier === tier
    return {
      tier,
      step: sameTier ? Math.min(draft!.step, STEPS.length - 1) : 0,
      values: sameTier ? draft!.values : { ...draft?.values, missionId: '', cabin: undefined },
      idempotencyKey: draft?.idempotencyKey ?? crypto.randomUUID(),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [tier, setTier] = useState<TierId>(initial.tier)
  const [step, setStep] = useState(initial.step)
  const [maxStep, setMaxStep] = useState(initial.step)
  const [direction, setDirection] = useState(1)
  const [submit, setSubmit] = useState<SubmitState>({ status: 'idle' })
  const idempotencyKey = useRef(initial.idempotencyKey)
  const heading = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)
  const missions = useMissions()

  const form = useForm<FormValues, unknown, ReservationPayload>({
    resolver: zodResolver(reservationSchema),
    mode: 'onTouched',
    defaultValues: { missionId: '', guests: 1, notes: '', ...initial.values },
  })

  const missionId = useWatch({ control: form.control, name: 'missionId' })
  const cabin = useWatch({ control: form.control, name: 'cabin' })
  const guests = useWatch({ control: form.control, name: 'guests' }) ?? 1
  const mission = missions.missions?.find((x) => x.id === missionId)

  // Persist the draft on every change so a reload never loses progress.
  useEffect(() => {
    const persist = () => saveDraft({ step, tier, values: form.getValues(), idempotencyKey: idempotencyKey.current })
    persist()
    const sub = form.watch(persist)
    return () => sub.unsubscribe()
  }, [form, step, tier])

  // Once a field shows an error, re-check it on every change so the message clears as soon as it's fixed.
  useEffect(() => {
    const sub = form.watch((_, { name }) => {
      if (name && form.getFieldState(name).error) void form.trigger(name)
    })
    return () => sub.unsubscribe()
  }, [form])

  useEffect(() => {
    if (isTier(params.get('tier')) && params.get('tier') !== tier) setParams({ tier }, { replace: true })
  }, [params, setParams, tier])

  // A remembered departure may have sold out or flown since: drop it and send the guest back to pick again.
  const loaded = missions.status === 'ready' ? missions.missions : undefined
  useEffect(() => {
    if (!loaded || !missionId) return
    const current = loaded.find((x) => x.id === missionId)
    if (!current || current.seatsLeft === 0) {
      form.setValue('missionId', '')
      setStep(0)
    }
  }, [loaded, missionId, form])

  // Move focus to the new step's heading so keyboard and screen-reader users land in the right place.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
    heading.current?.focus({ preventScroll: true })
  }, [step, reduced])

  const goTo = useCallback(
    (next: number) => {
      setDirection(next > step ? 1 : -1)
      setStep(next)
      setMaxStep((m) => Math.max(m, next))
      setSubmit((s) => (s.status === 'error' ? { status: 'idle' } : s))
    },
    [step],
  )

  const focusFirstError = (errors: FieldErrors<FormValues>) => {
    const first = STEPS.flatMap((s) => s.fields as readonly (keyof FormValues)[]).find((f) => errors[f])
    if (!first) return
    const target = stepForField(first)
    if (target !== step) goTo(target)
    // Wait for the step to mount before focusing.
    setTimeout(() => form.setFocus(first), target !== step ? 450 : 0)
  }

  const next = async () => {
    const fields = STEPS[step].fields as readonly (keyof FormValues)[]
    const valid = await form.trigger(fields)
    if (valid) goTo(step + 1)
    else focusFirstError(form.formState.errors)
  }

  const send = form.handleSubmit(async (payload) => {
    setSubmit({ status: 'submitting' })
    try {
      const result = await api.reserve(payload, idempotencyKey.current)
      clearDraft()
      setSubmit({ status: 'success', result, firstName: payload.firstName })
      window.scrollTo({ top: 0 })
    } catch (err) {
      const error =
        err instanceof RequestError ? err : new RequestError('unknown', 'Something went wrong. Please try again.')
      if (error.fields) {
        for (const [name, message] of Object.entries(error.fields)) form.setError(name as keyof FormValues, { message })
        focusFirstError(form.formState.errors)
      }
      if (error.code === 'not_enough_seats' || error.code === 'mission_not_found') missions.reload()
      setSubmit({ status: 'error', error })
    }
  }, focusFirstError)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (submit.status === 'submitting') return
    if (step < STEPS.length - 1) void next()
    else void send()
  }

  const changeTier = (t: TierId) => {
    setTier(t)
    setParams({ tier: t }, { replace: true })
  }

  if (submit.status === 'success') {
    return (
      <Shell>
        <main className="px-5 pt-32 pb-24 md:pt-40">
          <Success result={submit.result} firstName={submit.firstName} />
        </main>
      </Shell>
    )
  }

  const submitting = submit.status === 'submitting'
  const isLast = step === STEPS.length - 1

  return (
    <Shell step={step}>
      <main className="mx-auto grid max-w-[1240px] gap-12 px-5 pt-28 pb-24 md:px-10 md:pt-32 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
        <div className="min-w-0">
          {/* Stepper */}
          <nav aria-label="Reservation progress">
            <ol className="grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => {
                const reachable = i <= maxStep && !submitting
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      disabled={!reachable}
                      onClick={() => reachable && i !== step && goTo(i)}
                      aria-current={i === step ? 'step' : undefined}
                      className="group w-full text-left disabled:cursor-default"
                    >
                      <span className="block h-0.5 overflow-hidden rounded-full bg-line-2">
                        <m.span
                          className="block h-full bg-flare"
                          initial={false}
                          animate={{ width: i < step ? '100%' : i === step ? '50%' : '0%' }}
                          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                        />
                      </span>
                      <span
                        className={cn(
                          'mt-2.5 hidden font-mono text-[0.625rem] tracking-[0.12em] uppercase transition-colors sm:block',
                          i === step ? 'text-fg' : reachable ? 'text-fg-2 group-hover:text-fg' : 'text-mute',
                        )}
                      >
                        0{i + 1} {s.label}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>

          <div className="mt-10 md:mt-12">
            <p className="eyebrow sm:hidden">
              Step {step + 1} of {STEPS.length} · {STEPS[step].label}
            </p>
            <h1
              ref={heading}
              tabIndex={-1}
              className="mt-2 text-[clamp(2rem,1.5rem+2.2vw,3.25rem)] leading-[1.04] font-medium tracking-[-0.035em] outline-none sm:mt-0"
            >
              {COPY[step].title}
            </h1>
            <p className="mt-3 text-fg-2">{COPY[step].sub}</p>
          </div>

          {/* Compact summary on small screens */}
          <p className="mt-6 flex flex-wrap gap-x-2 gap-y-1 rounded-xl border border-line px-4 py-3 text-sm text-fg-2 lg:hidden">
            <span className="text-fg">{tierById(tier).name}</span>
            {mission && <span>· {formatDay(mission.departsAt)}</span>}
            {cabin && <span>· {cabinById(cabin).name}</span>}
            <span>
              · {guests} guest{guests > 1 ? 's' : ''}
            </span>
            <span className="ml-auto text-fg tabular-nums">
              {formatUsdCompact((tierById(tier).price + (cabin ? cabinById(cabin).supplement : 0)) * guests)}
            </span>
          </p>

          <FormProvider {...form}>
            <form noValidate onSubmit={onSubmit} className="mt-10" aria-busy={submitting}>
              <fieldset disabled={submitting} className="min-w-0">
                <AnimatePresence mode="wait" initial={false} custom={direction}>
                  <m.div
                    key={step}
                    custom={direction}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, x: direction * 28, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, x: direction * -28, filter: 'blur(4px)' }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {step === 0 && <MissionStep tier={tier} onTierChange={changeTier} missions={missions} />}
                    {step === 1 && <CabinStep tier={tier} seatsLeft={mission?.seatsLeft} />}
                    {step === 2 && <GuestStep guests={guests} />}
                    {step === 3 && <ReviewStep mission={mission} goTo={goTo} />}
                  </m.div>
                </AnimatePresence>
              </fieldset>

              <AnimatePresence>
                {submit.status === 'error' && (
                  <m.div
                    role="alert"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-8 flex flex-col gap-4 rounded-2xl border border-danger/30 bg-danger/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium">We couldn't confirm your reservation.</p>
                      <p className="mt-1 text-sm text-fg-2">{submit.error.message}</p>
                    </div>
                    {submit.error.code === 'not_enough_seats' || submit.error.code === 'mission_not_found' ? (
                      <Button type="button" variant="ghost" size="sm" onClick={() => goTo(0)}>
                        Choose another date
                      </Button>
                    ) : (
                      <Button type="submit" variant="ghost" size="sm">
                        Try again
                      </Button>
                    )}
                  </m.div>
                )}
              </AnimatePresence>

              <div className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-8">
                {step > 0 ? (
                  <Button type="button" variant="quiet" onClick={() => goTo(step - 1)} disabled={submitting}>
                    ← Back
                  </Button>
                ) : (
                  <Link href="/" className="text-sm text-fg-2 transition-colors hover:text-fg">
                    ← Back to site
                  </Link>
                )}
                <Button type="submit" size="lg" arrow={!submitting} disabled={submitting} className="min-w-[11rem]">
                  {submitting ? (
                    <>
                      <Spinner /> Sending…
                    </>
                  ) : isLast ? (
                    'Confirm reservation'
                  ) : (
                    'Continue'
                  )}
                </Button>
              </div>
            </form>
          </FormProvider>
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-28">
            <Summary tier={tier} mission={mission} cabin={cabin} guests={guests} />
          </div>
        </div>
      </main>
    </Shell>
  )
}

function Shell({ step, children }: { step?: number; children: React.ReactNode }) {
  return (
    <div className="relative min-h-svh overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-[radial-gradient(60%_60%_at_80%_0%,rgb(42_83_148/.25),transparent)]"
      />
      <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-ink/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 md:px-10">
          <Link href="/" aria-label="NEXA home">
            <Logo />
          </Link>
          {step !== undefined && (
            <p className="hidden font-mono text-[0.6875rem] tracking-[0.14em] text-mute uppercase sm:block">
              Reserve a seat · {step + 1}/{STEPS.length}
            </p>
          )}
          <Link href="/" className="text-sm text-fg-2 transition-colors hover:text-fg">
            Exit
          </Link>
        </div>
      </header>
      {children}
    </div>
  )
}

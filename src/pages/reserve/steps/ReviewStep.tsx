import { useFormContext, useWatch } from 'react-hook-form'
import { cabinById, quote, tierById, type Mission } from '../../../../shared/booking'
import { formatDay, formatUsd } from '../../../lib/format'
import type { FormValues } from '../types'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-4 py-3 text-sm sm:grid-cols-[10rem_1fr]">
      <dt className="text-mute">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}

function Group({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-5 md:p-6">
      <div className="flex items-center justify-between">
        <h3 className="eyebrow">{title}</h3>
        <button type="button" onClick={onEdit} className="text-sm text-flare-2 underline-offset-4 hover:underline">
          Edit<span className="sr-only"> {title.toLowerCase()}</span>
        </button>
      </div>
      <dl className="mt-2 divide-y divide-line">{children}</dl>
    </section>
  )
}

export function ReviewStep({ mission, goTo }: { mission: Mission | undefined; goTo: (step: number) => void }) {
  const { control } = useFormContext<FormValues>()
  const v = useWatch({ control }) as Partial<FormValues>
  const tier = mission ? tierById(mission.tier) : undefined
  const cabin = v.cabin ? cabinById(v.cabin) : undefined
  const guests = v.guests ?? 1
  const price = tier && cabin ? quote(tier.id, cabin.id, guests) : undefined

  return (
    <div className="space-y-4">
      <Group title="Mission" onEdit={() => goTo(0)}>
        <Row label="Mission">{tier ? `${tier.name} · ${tier.days} days` : '—'}</Row>
        <Row label="Launch">{mission ? formatDay(mission.departsAt) : '—'}</Row>
        <Row label="Return">{mission ? formatDay(mission.returnsAt) : '—'}</Row>
      </Group>
      <Group title="Cabin" onEdit={() => goTo(1)}>
        <Row label="Cabin">{cabin?.name ?? '—'}</Row>
        <Row label="Guests">{guests}</Row>
      </Group>
      <Group title="Lead guest" onEdit={() => goTo(2)}>
        <Row label="Name">
          {v.firstName} {v.lastName}
        </Row>
        <Row label="Email">{v.email}</Row>
        <Row label="Phone">{v.phone}</Row>
        <Row label="Country">{v.country}</Row>
        <Row label="Date of birth">{v.birthDate ? formatDay(v.birthDate) : '—'}</Row>
        {v.notes && <Row label="Notes">{v.notes}</Row>}
      </Group>
      {price && (
        <div className="flex items-baseline justify-between rounded-2xl bg-white/[0.03] p-5 md:p-6">
          <span className="text-fg-2">Indicative total</span>
          <span className="text-2xl font-medium tabular-nums">{formatUsd(price.total)}</span>
        </div>
      )}
      <p className="text-sm text-mute">
        Nothing is charged today. Your advisor confirms the final price after medical screening.
      </p>
    </div>
  )
}

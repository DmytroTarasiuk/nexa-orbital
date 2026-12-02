import type { z } from 'zod'
import type { reservationSchema } from '../../../shared/booking'

export type FormValues = z.input<typeof reservationSchema>

export const STEPS = [
  { id: 'mission', label: 'Mission date', fields: ['missionId'] },
  { id: 'cabin', label: 'Cabin', fields: ['cabin', 'guests'] },
  {
    id: 'guest',
    label: 'Guest details',
    fields: ['firstName', 'lastName', 'email', 'phone', 'country', 'birthDate', 'notes', 'consent'],
  },
  { id: 'review', label: 'Confirm', fields: [] },
] as const satisfies readonly { id: string; label: string; fields: readonly (keyof FormValues)[] }[]

/** First step that owns any of the given field names. */
export function stepForField(name: string) {
  const i = STEPS.findIndex((s) => (s.fields as readonly string[]).includes(name))
  return i === -1 ? STEPS.length - 1 : i
}
